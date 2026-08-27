import * as clientService from "./client.service.js";

export const getAll = async (req, res) => {
  try {
    const clients = await clientService.getClients();

    res.json(clients);
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

export const getOne = async (req, res) => {
  try {
    const client = await clientService.getClientById(
      req.params.id
    );

    if (!client) {
      return res.status(404).json({
        message: "Cliente no encontrado",
      });
    }

    res.json(client);
  } catch (error) {
    res.status(400).json({
      message: error.message,
    });
  }
};

export const create = async (req, res) => {
  try {
    const client = await clientService.createClient(
      req.body
    );

    res.status(201).json(client);
  } catch (error) {
    res.status(400).json({
      message: error.message,
    });
  }
};

export const update = async (req, res) => {
  try {
    const client = await clientService.updateClient(
      req.params.id,
      req.body
    );

    if (!client) {
      return res.status(404).json({
        message: "Cliente no encontrado",
      });
    }

    res.json(client);
  } catch (error) {
    res.status(400).json({
      message: error.message,
    });
  }
};

export const remove = async (req, res) => {
  try {
    const client = await clientService.deleteClient(
      req.params.id
    );

    if (!client) {
      return res.status(404).json({
        message: "Cliente no encontrado",
      });
    }

    res.json({
      message: "Cliente eliminado",
    });
  } catch (error) {
    res.status(400).json({
      message: error.message,
    });
  }
};