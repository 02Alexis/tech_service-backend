import mongoose from "mongoose";
import { env } from "./env.js";

let cached = global.mongoose;

if (!cached) {
  cached = global.mongoose = {
    conn: null,
    promise: null,
  };
}

export const connectDB = async () => {
  if (cached.conn) {
    return cached.conn;
  }

  if (!cached.promise) {
    if (!env.MONGO_URI) {
      throw new Error("MONGO_URI no está definida");
    }

    cached.promise = mongoose.connect(env.MONGO_URI, {
      serverSelectionTimeoutMS: 10000,
      maxPoolSize: 10,
    });
  }

  try {
    cached.conn = await cached.promise;

    console.log("MongoDB Atlas conectado");

    return cached.conn;
  } catch (error) {
    cached.promise = null;

    console.error("Error conectando a MongoDB:");
    console.error(error);

    throw error;
  }
};