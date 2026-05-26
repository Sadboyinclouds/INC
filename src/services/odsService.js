const { BaseApiService } = require("./baseApiService");

class OdsService extends BaseApiService {
  constructor(options) {
    super({
      systemName: "ODS",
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
          service: "ods",
          timeUtc: new Date().toISOString(),
        },
      });
    }

    return this.request({
      method: "GET",
      path: "/health",
    });
  }

  async getDashboardSummary() {
    if (this.dryRun) {
      return this.buildSyntheticResponse({
        method: "GET",
        path: "/dashboard/summary",
        status: 200,
        body: {
          truck: {
            status: "filling",
            cycleSeconds: 30,
            activeLoad: 4,
            queueDepth: 9,
            returningAtUtc: null,
          },
          totals: {
            acceptedOrders: 120,
            deliveredOrders: 103,
            rejectedOrders: 7,
            deliveryAttempts: 118,
            failedAttempts: 15,
            truckDispatches: 12,
            revenueTotal: 780,
          },
        },
      });
    }

    return this.request({
      method: "GET",
      path: "/dashboard/summary",
    });
  }

  async createOrder(payload) {
    if (this.dryRun) {
      const warehouseOrderNumber = payload?.warehouseOrderNumber || "";
      const city = payload?.destination?.city || "";
      const addressLine1 = payload?.destination?.addressLine1 || "";
      const postalCode = payload?.destination?.postalCode || "";

      if (!warehouseOrderNumber || !city || !addressLine1 || !postalCode) {
        return this.buildSyntheticResponse({
          method: "POST",
          path: "/orders",
          status: 400,
          body: {
            error: {
              code: "INVALID_PAYLOAD",
              message: "ODS rejected the delivery order payload.",
            },
          },
        });
      }

      return this.buildSyntheticResponse({
        method: "POST",
        path: "/orders",
        status: 202,
        body: {
          orderId: `ODS-${Date.now()}`,
          warehouseOrderNumber,
          status: "queued",
          message: "Order accepted",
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
  OdsService,
};
