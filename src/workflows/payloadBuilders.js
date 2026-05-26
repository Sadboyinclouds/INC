function buildAgnetOrderPayload(testCase, catalog) {
  const invalidVendor = testCase.scenarioName === "invalid-vendor";
  const invalidProduct = testCase.scenarioName === "invalid-product";
  const vendorId = invalidVendor ? `INVALID-${catalog.vendorId}` : catalog.vendorId;
  const productId = invalidProduct ? `INVALID-${catalog.productId}` : catalog.productId;
  const quantityAvailable = Number.isFinite(catalog.quantityAvailable) ? catalog.quantityAvailable : 999;

  return {
    vendorId,
    manifest: [
      {
        productId,
        quantityOrder: Math.max(1, Math.min(testCase.quantityOrder, quantityAvailable)),
      },
    ],
  };
}

function buildCisReservationPayload(testCase, catalog, agnetResponse) {
  const invalidProduct = testCase.scenarioName === "cis-invalid-product";
  const sourceOrderId = agnetResponse.body?.orderId || `${testCase.caseKey}-AGNET`;
  const shipmentId = testCase.shipmentId || sourceOrderId;
  const productId = invalidProduct ? `INVALID-${catalog.productId}` : catalog.productId;

  return {
    shipmentId,
    vendorId: catalog.vendorId,
    shipmentDate: new Date().toISOString(),
    items: [
      {
        productId,
        productName: catalog.productName,
        hierarchy: catalog.hierarchy,
        quantity: testCase.reservationQuantity,
        unit: catalog.unit,
      },
    ],
  };
}

function buildOdsOrderPayload(testCase, catalog, cisResponse) {
  const invalidDestination = testCase.scenarioName === "invalid-destination" || testCase.scenarioName === "evening-delivery-rejected";
  const destination = { ...catalog.defaultDestination };

  if (invalidDestination) {
    delete destination.postalCode;
  }

  return {
    warehouseOrderNumber: testCase.warehouseOrderNumber || `${testCase.caseKey}-WH`,
    destination,
    specialRequirements: {
      refrigeration: true,
      dropOff: testCase.scenarioName !== "evening-delivery-rejected",
    },
    requestedAtUtc: new Date().toISOString(),
  };
}

function extractVendorEntries(vendorsResponseBody) {
  if (!vendorsResponseBody) {
    return [];
  }

  if (Array.isArray(vendorsResponseBody)) {
    return vendorsResponseBody;
  }

  return vendorsResponseBody.items || vendorsResponseBody.vendors || [];
}

function normalizeVendorEntry(vendor, fallbackCatalog) {
  const manifest = Array.isArray(vendor?.manifest)
    ? vendor.manifest
    : Array.isArray(vendor?.products)
      ? vendor.products
      : Array.isArray(vendor?.availableManifest)
        ? vendor.availableManifest
        : [];
  const firstProduct = manifest[0] || {};

  return {
    vendorId: vendor?.vendorId || fallbackCatalog.vendorId,
    productId: firstProduct.productId || fallbackCatalog.productId,
    productName: firstProduct.productName || fallbackCatalog.productName,
    quantityAvailable: Number(firstProduct.quantityAvailable || firstProduct.quantity || fallbackCatalog.quantityAvailable || 999),
    unit: firstProduct.unit || fallbackCatalog.unit,
    hierarchy: Array.isArray(firstProduct.hierarchy) ? firstProduct.hierarchy : fallbackCatalog.hierarchy,
    defaultDestination: fallbackCatalog.defaultDestination,
  };
}

function resolveAgnetCatalog(vendorsResponseBody, fallbackCatalog) {
  const entries = extractVendorEntries(vendorsResponseBody);
  const activeVendor = entries.find((vendor) => {
    const state = String(vendor?.regState || vendor?.status || "").toLowerCase();
    return state === "active" || state === "new" || !state;
  }) || entries[0];

  if (!activeVendor) {
    return fallbackCatalog;
  }

  return normalizeVendorEntry(activeVendor, fallbackCatalog);
}

function extractInventoryItems(inventoryResponseBody) {
  if (!inventoryResponseBody) {
    return [];
  }

  if (Array.isArray(inventoryResponseBody)) {
    return inventoryResponseBody;
  }

  return inventoryResponseBody.items || [];
}

function resolveCisCatalog(inventoryResponseBody, fallbackCatalog) {
  const items = extractInventoryItems(inventoryResponseBody);
  const selectedItem = items.find((item) => Number(item?.quantityOnHand ?? item?.quantity ?? 0) > 0) || items[0];

  if (!selectedItem) {
    return fallbackCatalog;
  }

  return {
    vendorId: selectedItem.vendorId && selectedItem.vendorId !== "MULTI" ? selectedItem.vendorId : fallbackCatalog.vendorId,
    productId: selectedItem.productId || fallbackCatalog.productId,
    productName: selectedItem.productName || fallbackCatalog.productName,
    quantityOnHand: Number(selectedItem.quantityOnHand ?? selectedItem.quantity ?? fallbackCatalog.quantityOnHand ?? 999),
    unit: selectedItem.unit || fallbackCatalog.unit,
    hierarchy: Array.isArray(selectedItem.hierarchy) ? selectedItem.hierarchy : fallbackCatalog.hierarchy,
    shipmentDate: new Date().toISOString(),
  };
}

module.exports = {
  buildAgnetOrderPayload,
  buildCisReservationPayload,
  buildOdsOrderPayload,
  extractInventoryItems,
  extractVendorEntries,
  resolveAgnetCatalog,
  resolveCisCatalog,
};
