const { BaseApiService } = require("./baseApiService");

class AgnetService extends BaseApiService {
  constructor(options) {
    super({
      systemName: "AgNet",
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
          service: "agnet",
          section: "Section 1",
        },
      });
    }

    return this.request({
      method: "GET",
      path: "/health",
    });
  }

  async listVendors() {
    if (this.dryRun) {
      return this.buildSyntheticResponse({
        method: "GET",
        path: "/vendors?includeInactive=true",
        status: 200,
        body: {
          items: [
          {
              vendorId: "NORTHFIELD-HARVEST-FARMS",
              regState: "Active",
              manifest: [
              {
                  productId: "PROD-CARROTS",
                  productName: "Carrots",
                  quantityAvailable: 250,
                  unit: "kg",
                  hierarchy: ["Produce", "RootVegetables", "Carrots"],
              },
              ],
          },
          ],
        },
      });
    }

    return this.request({
      method: "GET",
      path: "/vendors?includeInactive=true",
    });
  }

  async submitOrder(payload) {
    if (this.dryRun) {
      const vendorId = payload?.vendorId || "";
      const productId = payload?.manifest?.[0]?.productId || "";
      const quantityOrdered = Number(payload?.manifest?.[0]?.quantityOrder || 0);
      const isInvalidVendor = vendorId.startsWith("INVALID");
      const isInvalidProduct = productId.startsWith("INVALID");
      const isInvalidQuantity = quantityOrdered <= 0;

      if (isInvalidVendor || isInvalidProduct || isInvalidQuantity) {
        return this.buildSyntheticResponse({
          method: "POST",
          path: "/orders",
          status: 400,
          body: {
            error: {
              code: "INVALID_ORDER",
              message: "AgNet rejected the supplier order payload.",
            },
          },
        });
      }

      return this.buildSyntheticResponse({
        method: "POST",
        path: "/orders",
        status: 200,
        body: {
          status: "accepted",
          orderId: `AG-${Date.now()}`,
          vendorId,
          regState: "Active",
          orderCount: 1,
          message: "Order accepted and inventory decremented",
        },
      });
    }

    return this.request({
      method: "POST",
      path: "/orders",
      body: payload,
    });
  }
}

module.exports = {
  AgnetService,
};
