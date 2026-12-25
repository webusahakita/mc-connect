<?php

namespace App\Http\Controllers;

use App\Models\Event;
use App\Models\VendorResource;
use App\Services\PlanService;
use Illuminate\Http\Request;

class ResourceApiController extends Controller
{
    public function index(Request $request, PlanService $plans)
    {
        $mc = $request->attributes->get('mc');
        $items = VendorResource::where('mc_id', $mc->id)->orderBy('id')->get();
        $entitlements = $plans->resolveEntitlements($mc);

        return response()->json([
            'success' => true,
            'data' => $items,
            'quota' => [
                'used' => $items->where('is_active', true)->count(),
                'limit' => $entitlements['limits']['max_resources'] ?? null,
            ],
        ]);
    }

    public function store(Request $request, PlanService $plans)
    {
        $mc = $request->attributes->get('mc');
        $validated = $request->validate([
            'name' => 'required|string|max:120',
            'role' => 'nullable|string|max:100',
            'resource_type' => 'required|in:person,equipment,set',
            'is_active' => 'nullable|boolean',
        ]);

        $entitlements = $plans->resolveEntitlements($mc);
        $limit = $entitlements['limits']['max_resources'] ?? null;
        $isActive = $validated['is_active'] ?? true;

        if ($isActive && $limit !== null) {
            $current = VendorResource::where('mc_id', $mc->id)->where('is_active', true)->count();
            if ($current >= (int) $limit) {
                return response()->json([
                    'success' => false,
                    'code' => 'PLAN_LIMIT_REACHED',
                    'limit' => (int) $limit,
                    'used' => $current,
                    'message' => "Batas paket tercapai ({$current}/{$limit} kru/aset aktif). Silakan upgrade paket untuk menambah kapasitas.",
                    'support_whatsapp' => config('saas.support_whatsapp'),
                ], 403);
            }
        }

        $resource = VendorResource::create([
            'mc_id' => $mc->id,
            'name' => $validated['name'],
            'role' => $validated['role'] ?? null,
            'resource_type' => $validated['resource_type'],
            'is_active' => $isActive,
        ]);

        return response()->json(['success' => true, 'data' => $resource], 201);
    }

    public function update(Request $request, int $id)
    {
        $mc = $request->attributes->get('mc');
        $resource = VendorResource::where('mc_id', $mc->id)->findOrFail($id);

        $validated = $request->validate([
            'name' => 'sometimes|string|max:120',
            'role' => 'nullable|string|max:100',
            'resource_type' => 'sometimes|in:person,equipment,set',
            'is_active' => 'sometimes|boolean',
        ]);

        $resource->update($validated);
        return response()->json(['success' => true, 'data' => $resource]);
    }

    public function destroy(Request $request, int $id)
    {
        $mc = $request->attributes->get('mc');
        $resource = VendorResource::where('mc_id', $mc->id)->findOrFail($id);
        $resource->delete();
        return response()->json(['success' => true, 'message' => 'Kru/aset berhasil dihapus.']);
    }

    public function assignToEvent(Request $request, int $eventId)
    {
        $mc = $request->attributes->get('mc');
        $event = Event::whereHas('client', fn ($q) => $q->where('mc_id', $mc->id))->findOrFail($eventId);

        $validated = $request->validate([
            'resource_ids' => 'required|array',
            'resource_ids.*' => 'integer',
        ]);

        $validIds = VendorResource::where('mc_id', $mc->id)
            ->whereIn('id', $validated['resource_ids'])
            ->pluck('id')
            ->all();

        $event->assignedResources()->sync($validIds);

        return response()->json([
            'success' => true,
            'assigned_resource_ids' => $validIds,
        ]);
    }
}
