import Client from "./client.model.js";

export const getClients = async () => {
  return await Client.find().sort({
    name: 1,
  });
};

export const getClientById = async (id) => {
  return await Client.findById(id);
};

export const createClient = async (data) => {
  return await Client.create({
    name: data.name,
    phone: data.phone,
    alternativePhone: data.alternativePhone || "",
    email: data.email || "",
    address: data.address || "",
    documentType: data.documentType || "",
    documentNumber: data.documentNumber || "",
  });
};

export const updateClient = async (id, data) => {
  return await Client.findByIdAndUpdate(
    id,
    {
      name: data.name,
      phone: data.phone,
      alternativePhone: data.alternativePhone || "",
      email: data.email || "",
      address: data.address || "",
      documentType: data.documentType || "",
      documentNumber: data.documentNumber || "",
    },
    {
      new: true,
      runValidators: true,
    }
  );
};

export const deleteClient = async (id) => {
  return await Client.findByIdAndDelete(id);
};