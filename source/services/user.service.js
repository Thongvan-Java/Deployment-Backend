import CryptoJS from "crypto-js";
import { ResponseMessages } from "../utils/responseMessages.js";
import { prisma } from "../model/prisma.js";
import jwt from "jsonwebtoken";
import { 
  SECRET_KEY,
  SECRET_KEY_REFRESH,
  JWT_ACCESS_EXPIRES_IN,
  JWT_REFRESH_EXPIRES_IN,
} from "../config/globalkeys.js";


export const Encrypt = async (data) => {
  return CryptoJS.AES.encrypt(data, SECRET_KEY).toString();
};

export const Decrypt = async (data) => {
  return CryptoJS.AES.decrypt(data, SECRET_KEY).toString(CryptoJS.enc.Utf8);
};

export const GenerateToken = async (userId) => {
  return new Promise((resolve, reject) => {
    try {
      const payload = { id: userId };

      const accessToken = jwt.sign(payload, SECRET_KEY, { expiresIn: JWT_ACCESS_EXPIRES_IN });
      const refreshToken = jwt.sign(payload, SECRET_KEY_REFRESH, { expiresIn: JWT_REFRESH_EXPIRES_IN });

      resolve({ accessToken, refreshToken });
    } catch (error) {
      reject(error);
    }
  });
};


export const VerifyToken = async (token) => {
  return new Promise(async (resolve) => {
    try {
      jwt.verify(token, SECRET_KEY, async (err, decode) => {
        if (err) {
          if (err.name === "TokenExpiredError") {
            return resolve({ expired: true, message: "Token has expired. Please log in again." });
          }
          return resolve(null);
        }

        const data = await prisma.user.findUnique({ where: { id: decode.id } });
        if (!data) return resolve(null);

        return resolve(data);
      });
    } catch (error) {
      return resolve(null);
    }
  });
};

export const VerifyRefreshToken = async (refreshToken) => {
  return new Promise(async (resolve, reject) => {
    try {
      jwt.verify(refreshToken, SECRET_KEY_REFRESH, async (err, decode) => {
        if (err) return reject(err);

        const data = await prisma.user.findUnique({ where: { id: decode.id } });
        if (!data) return reject("Error Verify Token");

        const token = await GenerateToken(data.id);
        if (!token) return reject("Error Generate RefreshToken");

        return resolve(token);
      });
    } catch (error) {
      return reject(error);
    }
  });
};

export const FindOneUser = async (email) => {
  return new Promise(async (resolve, reject) => {
    try {
      const data = await prisma.user.findFirst({ where: { email } });
      if (!data) return resolve(null);
      resolve(data);
    } catch (error) {
      reject(error);
    }
  });
};

export const CheckPassword = async (password) => {
  return new Promise(async (resolve, reject) => {
    try {
      const data = await prisma.user.findFirst({ where: { password } });
      if (data) return reject(ResponseMessages.Success.AlreadyExists);
      resolve(true);
    } catch (error) {
      reject(error);
    }
  });
};

