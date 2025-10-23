
import { v2 as cloudinary } from 'cloudinary';
import { CloudinaryStorage } from 'multer-storage-cloudinary';
import { 
  CLOUDINARY_CLOUD_NAME,
  CLOUDINARY_API_KEY,
  CLOUDINARY_API_SECRET
   
} from '../config/globalkeys.js';

cloudinary.config({
  cloud_name: CLOUDINARY_CLOUD_NAME,
  api_key: CLOUDINARY_API_KEY,
  api_secret: CLOUDINARY_API_SECRET,
});

export const  userStorage = new CloudinaryStorage({
  cloudinary,
  params: {
    folder: 'user_profiles',
    allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
  },
});

export const tenantStorage = new CloudinaryStorage({
  cloudinary,
  params: {
    folder: 'tenant_profiles',
    allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
  },
});

export const roomTypeStorage = new CloudinaryStorage({
  cloudinary,
  params: {
    folder: 'roomtype_images',
    allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],  
  },
});

export { cloudinary };
