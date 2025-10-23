import mongoose from "mongoose";
import { DATABASE_URL } from "./globalkeys.js";

export const connectDatabase = async () => {
  try {
    await mongoose.connect(DATABASE_URL, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log("Connection to MongoDB was successful");
  } catch (err) {
    console.error(" Error connecting to MongoDB:", err.message);
  }
};
