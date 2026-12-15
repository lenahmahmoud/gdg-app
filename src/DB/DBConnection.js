import mongoose from 'mongoose';
import { DB_URI } from '../../config/configServices.js';

export default async function DBConnection() {
  try {
    await mongoose.connect(DB_URI);
    console.log("You successfully connected to MongoDB");

  } catch (error) {
    console.log("DB connected failed :");
    throw error

  }
}