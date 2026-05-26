const { BaseApiService } = require("./baseApiService");

class CisService extends BaseApiService {
  constructor(options) {
    super({
      systemName: "CIS",
      ...options,
    });
  }

  async healthCheck() {
    if (this.dryRun) {
      return this.buildSyntheticResponse({
        method: "GET",
        path: "/health",
        status: 200,
        body: {
          status: "ok",
          service: "cis",
          section: "Section 1",
        },
      });
    }

    return this.request({
      method: "GET",
      path: "/health",
    });
  }

  async getPooledInventory() {
    if (this.dryRun) {
      return this.buildSyntheticResponse({
        method: "GET",
        path: "/inventory/pooled",
        status: 200,
        body: {
          page: 1,
          pageSize: 100,
          total: 1,
          hasNext: false,
          items: [
            {
              productId: "PROD-CARROTS",
              productName: "Carrots",
              hierarchy: ["Produce", "RootVegetables", "Carrots"],
              quantity: 250,
              unit: "kg",
            },
          ],
        },
      });
    }

    return this.request({
      method: "GET",
      path: "/inventory/pooled",
    });
  }

  async getVendorInventory() {
    if (this.dryRun) {
      return this.buildSyntheticResponse({
        method: "GET",
        path: "/vendors/inventory",
        status: 200,
        body: {
          page: 1,
          pageSize: 100,
          total: 1,
          hasNext: false,
          items: [
            {
              productId: "PROD-CARROTS",
              productName: "Carrots",
              vendorId: "NORTHFIELD-HARVEST-FARMS",
              hierarchy: ["Produce", "RootVegetables", "Carrots"],
              quantity: 250,
              unit: "kg",
            },
          ],
        },
      });
    }

    return this.request({
      method: "GET",
      path: "/vendors/inventory",
    });
  }

  async createVendorReservation(payload) {
    if (this.dryRun) {
      const vendorId = payload?.vendorId || "";
      const productId = payload?.items?.[0]?.productId || "";
      const quantity = Number(payload?.items?.[0]?.quantity || 0);
      const isInvalidVendor = vendorId.startsWith("INVALID");
      const isInvalidProduct = productId.startsWith("INVALID");
      const isInvalidQuantity = quantity <= 0;

      if (isInvalidVendor || isInvalidProduct || isInvalidQuantity) {
        return this.buildSyntheticResponse({
          method: "POST",
          path: "/vendors/reservations",
          status: 400,
          body: {
            error: {
              code: "INVALID_RESERVATION",
              message: "CIS rejected the vendor reservation payload.",
            },
          },
        });
      }

      return this.buildSyntheticResponse({
        method: "POST",
        path: "/vendors/reservations",
        status: 200,
        body: {
          status: "accepted",
          vendorId,
          inventoryItemsUpdated: payload.items.length,
        },
      });
    }

    return this.request({
      method: "POST",
      path: "/vendors/reservations",
      body: payload,
    });
  }
}

module.exports = {
  CisService,
};
