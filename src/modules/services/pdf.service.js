import PDFDocument from "pdfkit";
import https from "https";

const fieldLabels = {
  ram: "RAM",
  screen: "Pantalla",
  processor: "Procesador",
  video_card: "Tarjeta de video",
  power_supply: "Fuente de poder",
  ssd: "Disco SSD",
  charger: "Cargador",
  keyboard: "Teclado",
};

const statusLabels = {
  entry: "Ingresado",
  process: "En proceso",
  wait: "En espera",
  finalized: "Finalizado",
};

const categoryLabels = {
  reception: "Recepción",
  diagnostic: "Diagnóstico",
  repair: "Reparación",
  delivery: "Entrega",
};

const drawSectionTitle = (doc, title) => {
  doc.fontSize(13).fillColor("#1e293b").font("Helvetica-Bold").text(title);

  doc
    .moveTo(50, doc.y + 5)
    .lineTo(545, doc.y + 5)
    .strokeColor("#cbd5e1")
    .stroke();

  doc.moveDown(1);
};

const drawField = (doc, label, value) => {
  doc
    .font("Helvetica-Bold")
    .fontSize(10)
    .fillColor("#475569")
    .text(`${label}: `, {
      continued: true,
    });

  doc
    .font("Helvetica")
    .fillColor("#0f172a")
    .text(value || "-");
};

const dataUriToBuffer = (dataUri) => {
  if (!dataUri) {
    return null;
  }

  const matches = dataUri.match(/^data:(.+);base64,(.+)$/);

  if (!matches) {
    return null;
  }

  return Buffer.from(matches[2], "base64");
};

const imageUrlToBuffer = (url) => {
  return new Promise((resolve, reject) => {
    https
      .get(url, (response) => {
        const chunks = [];

        response.on("data", (chunk) => chunks.push(chunk));

        response.on("end", () => {
          resolve(Buffer.concat(chunks));
        });

        response.on("error", reject);
      })
      .on("error", reject);
  });
};

export const generateServicePdf = async (service, res) => {
  try {
    if (!service) {
      return res.status(404).json({
        message: "Servicio no encontrado",
      });
    }

    /*
     * El PDF solamente debe poder generarse
     * cuando la orden está finalizada.
     */
    if (service.status !== "finalized") {
      return res.status(400).json({
        message: "La orden todavía no está finalizada",
      });
    }

    /*
     * Buscar quién finalizó la orden.
     */
    const finalizedEvent = service.timeline?.find(
      (item) => item.status === "finalized",
    );

    const finalizedUser = finalizedEvent?.user;

    const doc = new PDFDocument({
      size: "A4",
      margin: 50,
      bufferPages: true,
    });

    res.setHeader("Content-Type", "application/pdf");

    res.setHeader(
      "Content-Disposition",
      `inline; filename=${service.code}.pdf`,
    );

    doc.pipe(res);

    /*
     * =========================================
     * ENCABEZADO
     * =========================================
     */

    doc
      .fontSize(22)
      .font("Helvetica-Bold")
      .fillColor("#0f172a")
      .text("ORDEN DE SERVICIO", {
        align: "center",
      });

    doc.moveDown(0.4);

    doc
      .fontSize(10)
      .font("Helvetica")
      .fillColor("#64748b")
      .text("Servicio técnico", {
        align: "center",
      });

    doc.moveDown();

    doc
      .moveTo(50, doc.y)
      .lineTo(545, doc.y)
      .strokeColor("#2563eb")
      .lineWidth(2)
      .stroke();

    doc.moveDown();

    /*
     * =========================================
     * INFORMACIÓN DE LA ORDEN
     * =========================================
     */

    drawSectionTitle(doc, "INFORMACIÓN DE LA ORDEN");

    drawField(doc, "Código", service.code);

    drawField(doc, "Estado", statusLabels[service.status] || service.status);

    drawField(
      doc,
      "Fecha de ingreso",
      new Date(service.createdAt).toLocaleDateString("es-CO"),
    );

    drawField(
      doc,
      "Fecha de finalización",
      finalizedEvent?.date
        ? new Date(finalizedEvent.date).toLocaleDateString("es-CO")
        : "-",
    );

    doc.moveDown();

    /*
     * =========================================
     * CLIENTE
     * =========================================
     */

    drawSectionTitle(doc, "INFORMACIÓN DEL CLIENTE");

    drawField(doc, "Nombre", service.customer?.name);

    drawField(doc, "Teléfono", service.customer?.phone);

    drawField(doc, "Correo", service.customer?.email);

    drawField(doc, "Dirección", service.customer?.address);

    doc.moveDown();

    /*
     * =========================================
     * EQUIPO
     * =========================================
     */

    drawSectionTitle(doc, "EQUIPO");

    drawField(doc, "Tipo de equipo", service.equipmentType?.name);

    doc.moveDown();

    /*
     * =========================================
     * DESCRIPCIÓN
     * =========================================
     */

    drawSectionTitle(doc, "DESCRIPCIÓN DEL SERVICIO");

    doc
      .font("Helvetica")
      .fontSize(10)
      .fillColor("#0f172a")
      .text(service.description || "Sin descripción", {
        width: 495,
        lineGap: 3,
      });

    doc.moveDown();

    /*
     * =========================================
     * DATOS TÉCNICOS
     * =========================================
     */

    drawSectionTitle(doc, "INFORMACIÓN TÉCNICA");

    const formData =
      service.formData instanceof Map
        ? Object.fromEntries(service.formData)
        : service.formData || {};

    Object.entries(formData).forEach(([key, value]) => {
      const label = fieldLabels[key] || key;

      drawField(doc, label, value);
    });

    doc.moveDown();

    /*
     * =========================================
     * OBSERVACIONES
     * =========================================
     */

    drawSectionTitle(doc, "OBSERVACIONES");

    if (service.observations?.length) {
      service.observations.forEach((observation) => {
        doc
          .font("Helvetica")
          .fontSize(10)
          .fillColor("#0f172a")
          .text(`• ${observation.text}`, {
            width: 495,
            lineGap: 3,
          });

        doc.moveDown(0.3);
      });
    } else {
      doc
        .font("Helvetica")
        .fontSize(10)
        .fillColor("#64748b")
        .text("No hay observaciones registradas.");
    }

    doc.moveDown(2);

    /*
     * =========================================
     * TÉCNICO QUE FINALIZÓ
     * =========================================
     */

    drawSectionTitle(doc, "CIERRE DEL SERVICIO");

    drawField(
      doc,
      "Técnico responsable",
      finalizedUser?.name || "No disponible",
    );

    doc.moveDown(1);

    /*
     * =========================================
     * FIRMAS
     * =========================================
     */

    const signatureY = doc.y;

    const customerSignatureBuffer = dataUriToBuffer(
      service.customer?.signature,
    );

    const technicianSignatureBuffer = dataUriToBuffer(finalizedUser?.signature);

    /*
     * =========================================
     * FIRMA DEL CLIENTE
     * =========================================
     */

    doc
      .font("Helvetica-Bold")
      .fontSize(11)
      .fillColor("#475569")
      .text("Firma del cliente", 60, signatureY, {
        width: 195,
        align: "center",
      });

    if (customerSignatureBuffer) {
      try {
        doc.image(customerSignatureBuffer, 60, signatureY + 15, {
          fit: [195, 55],
          align: "center",
          valign: "center",
        });
      } catch (error) {
        console.error("No se pudo cargar la firma del cliente:", error.message);
      }
    }

    doc
      .moveTo(60, signatureY + 75)
      .lineTo(255, signatureY + 75)
      .strokeColor("#64748b")
      .stroke();

    doc
      .font("Helvetica")
      .fontSize(9)
      .fillColor("#64748b")
      .text(service.customer?.name || "Cliente", 60, signatureY + 80, {
        width: 195,
        align: "center",
      });

    /*
     * =========================================
     * FIRMA DEL TÉCNICO
     * =========================================
     */

    doc
      .font("Helvetica-Bold")
      .fontSize(11)
      .fillColor("#475569")
      .text("Firma del técnico", 340, signatureY, {
        width: 195,
        align: "center",
      });

    if (technicianSignatureBuffer) {
      try {
        doc.image(technicianSignatureBuffer, 340, signatureY + 15, {
          fit: [195, 55],
          align: "center",
          valign: "center",
        });
      } catch (error) {
        console.error("No se pudo cargar la firma del técnico:", error.message);
      }
    }

    doc
      .moveTo(340, signatureY + 75)
      .lineTo(535, signatureY + 75)
      .strokeColor("#64748b")
      .stroke();

    doc
      .font("Helvetica")
      .fontSize(9)
      .fillColor("#64748b")
      .text(
        finalizedUser?.name || "Técnico responsable",
        340,
        signatureY + 80,
        {
          width: 195,
          align: "center",
        },
      );

    /*
     * =========================================
     * EVIDENCIAS FOTOGRÁFICAS
     * =========================================
     */

    if (service.images?.length) {
      doc.addPage();

      drawSectionTitle(doc, "EVIDENCIAS FOTOGRÁFICAS");

      let x = 50;
      let y = doc.y;

      const imageWidth = 220;
      const imageHeight = 150;
      const gap = 20;

      for (let index = 0; index < service.images.length; index++) {
        const image = service.images[index];

        try {
          const buffer = await imageUrlToBuffer(image.url);

          doc
            .font("Helvetica-Bold")
            .fontSize(10)
            .fillColor("#2563eb")
            .text(categoryLabels[image.category] || image.category, x, y);

          doc.image(buffer, x, y + 18, {
            fit: [imageWidth, imageHeight],
            align: "center",
          });

          doc
            .font("Helvetica")
            .fontSize(8)
            .fillColor("#475569")
            .text(
              image.description || "Sin descripción",
              x,
              y + imageHeight + 24,
              {
                width: imageWidth,
              },
            );
        } catch (error) {
          console.error("Error cargando imagen:", error.message);

          doc
            .font("Helvetica")
            .fontSize(9)
            .fillColor("red")
            .text("No se pudo cargar la imagen.", x, y + 20);
        }

        // Dos imágenes por fila
        if (x === 50) {
          x = 50 + imageWidth + gap;
        } else {
          x = 50;
          y += imageHeight + 70;
        }

        // Si ya no cabe otra fila, crear nueva página.
        if (y + imageHeight + 60 > 720) {
          doc.addPage();
          y = 60;
          x = 50;
        }
      }
    }

    /*
     * =========================================
     * PIE DE PÁGINA
     * =========================================
     */

    const range = doc.bufferedPageRange();

    for (let i = range.start; i < range.start + range.count; i++) {
      doc.switchToPage(i);

      doc
        .fontSize(8)
        .fillColor("#94a3b8")
        .text(`Documento generado para la orden ${service.code}`, 50, 790, {
          align: "center",
          width: 495,
        });
    }

    doc.end();
  } catch (error) {
    console.error("ERROR GENERANDO PDF:", error);

    /*
     * Es importante no intentar enviar
     * otra respuesta si el PDF ya comenzó
     * a enviarse.
     */
    if (!res.headersSent) {
      return res.status(500).json({
        message: "Error al generar el PDF",
      });
    }

    res.end();
  }
};
