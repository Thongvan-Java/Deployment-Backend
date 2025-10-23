
import multer from "multer";
import { userStorage, tenantStorage, roomTypeStorage } from "../config/cloudinary.folderImage.js";

const uploadUser = multer({ storage: userStorage });
const uploadTenant = multer({ storage: tenantStorage });
const uploadRoomType = multer({ storage: roomTypeStorage });

export const conditionalUserMulter = (req, res, next) => {
  if (req.is("multipart/form-data")) {
    return uploadUser.single("profile")(req, res, next);
  }
  next();
};

export const conditionalTenantMulter = (req, res, next) => {
  if (req.is("multipart/form-data")) {
    return uploadTenant.single("profile")(req, res, next);
  }
  next();
};

export const conditionalRoomTypeMulter = (req, res, next) => {
  if (req.is("multipart/form-data")) {
    return uploadRoomType.single("image")(req, res, next);
  }
  next();
};
