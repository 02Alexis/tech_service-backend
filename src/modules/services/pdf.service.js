import PDFDocument from "pdfkit";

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

const drawSectionTitle = (doc, title) => {
  doc
    .fontSize(13)
    .fillColor("#1e293b")
    .font("Helvetica-Bold")
    .text(title);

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
      (item) => item.status === "finalized"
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
      `inline; filename=${service.code}.pdf`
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

    drawField(
      doc,
      "Estado",
      statusLabels[service.status] || service.status
    );

    drawField(
      doc,
      "Fecha de ingreso",
      new Date(service.createdAt).toLocaleDateString("es-CO")
    );

    drawField(
      doc,
      "Fecha de finalización",
      finalizedEvent?.date
        ? new Date(finalizedEvent.date).toLocaleDateString("es-CO")
        : "-"
    );

    doc.moveDown();

    /*
     * =========================================
     * CLIENTE
     * =========================================
     */

    drawSectionTitle(doc, "INFORMACIÓN DEL CLIENTE");

    drawField(
      doc,
      "Nombre",
      service.customer?.name
    );

    drawField(
      doc,
      "Teléfono",
      service.customer?.phone
    );

    drawField(
      doc,
      "Correo",
      service.customer?.email
    );

    drawField(
      doc,
      "Dirección",
      service.customer?.address
    );

    doc.moveDown();

    /*
     * =========================================
     * EQUIPO
     * =========================================
     */

    drawSectionTitle(doc, "EQUIPO");

    drawField(
      doc,
      "Tipo de equipo",
      service.equipmentType?.name
    );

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
      finalizedUser?.name || "No disponible"
    );

    doc.moveDown(1);

    /*
    * =========================================
    * FIRMA DEL TÉCNICO
    * =========================================
    */

    const signatureY = doc.y;

    const signatureBuffer = dataUriToBuffer(
      finalizedUser?.signature
    );

    // Título
    doc
      .font("Helvetica-Bold")
      .fontSize(11)
      .fillColor("#475569")
      .text("Firma del técnico", 200, signatureY, {
        width: 195,
        align: "center",
      });

    // Firma digital
    if (signatureBuffer) {
      try {
        doc.image(signatureBuffer, 200, signatureY + 15, {
          fit: [195, 55],
          align: "center",
          valign: "center",
        });
      } catch (error) {
        console.error(
          "No se pudo cargar la firma:",
          error.message
        );
      }
    }

    // Línea de firma
    doc
      .moveTo(200, signatureY + 75)
      .lineTo(395, signatureY + 75)
      .strokeColor("#64748b")
      .stroke();

    // Nombre del técnico
    doc
      .font("Helvetica")
      .fontSize(9)
      .fillColor("#64748b")
      .text(
        finalizedUser?.name || "Técnico responsable",
        200,
        signatureY + 80,
        {
          width: 195,
          align: "center",
        }
      );

    /*
     * =========================================
     * PIE DE PÁGINA
     * =========================================
     */

    const range = doc.bufferedPageRange();

    for (
      let i = range.start;
      i < range.start + range.count;
      i++
    ) {
      doc.switchToPage(i);

      doc
        .fontSize(8)
        .fillColor("#94a3b8")
        .text(
          `Documento generado para la orden ${service.code}`,
          50,
          790,
          {
            align: "center",
            width: 495,
          }
        );
    }

    doc.end();
  } catch (error) {
    console.error(
      "ERROR GENERANDO PDF:",
      error
    );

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