import Counter from "../modules/services/counter.model.js";
import ServiceOrder from "../modules/services/service.model.js";

export const generateServiceCode = async () => {
  const year = new Date().getFullYear();

  while (true) {
    const counter = await Counter.findOneAndUpdate(
      {
        name: "service_order",
      },
      {
        $inc: {
          sequence: 1,
        },
      },
      {
        returnDocument: "after",
        upsert: true,
      },
    );

    const code = `SRV-${String(counter.sequence).padStart(2, "0")}`;

    const exists = await ServiceOrder.exists({
      code,
    });

    if (!exists) {
      return code;
    }
  }
};