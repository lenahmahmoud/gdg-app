import mongoose from "mongoose";
import { DB_URI } from "../../config/configServices.js";

export default async function DBConnection() {
  try {
    await mongoose.connect(DB_URI);
    console.log("db is connected");
  } catch (error) {
    console.log("db connection failed", error.message);
    
  }
}