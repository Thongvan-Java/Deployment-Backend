
import express from "express";
import multer from "multer";
import { userStorage, tenantStorage, roomTypeStorage } from "../cloudinary/cloudinary.folderImage.js";
import { authentication } from "../middlewares/authentication.middleware.js";
import { authorizeByRole } from "../middlewares/authorization.middleware.js";

import UserController from "../controllers/user.controller.js";
import TenantController from "../controllers/tenant.controller.js";
import RoomTypeController from "../controllers/roomtype.controller.js";
import RoomController from "../controllers/room.controller.js";
import RentalContractController from "../controllers/rentalcontract.controller.js";
import BookingController from "../controllers/booking.controller.js";
import StayController from "../controllers/stay.controller.js";
import PaymentController from "../controllers/payment.controller.js";
import NotificationController from "../controllers/notification.controller.js";

const route = express.Router();


const user = "/user";
const uploadUser = multer({ storage: userStorage });

route.post(`${user}/register`, uploadUser.single("profile"), UserController.Register);
route.post(`${user}/login`, UserController.Login);
route.put(`${user}/refreshToken`, authentication, UserController.RefreshToken);
route.post(`${user}/forgotPassword`, UserController.ForgotPassword);
route.get(`${user}/getAll`, authentication, authorizeByRole("admin"), UserController.getAll);
route.get(`${user}/getOne/:user_id`, authentication, UserController.getById);
route.put(`${user}/update/:user_id`, authentication, authorizeByRole("admin"), UserController.update);
route.delete(`${user}/delete/:user_id`, authentication, authorizeByRole("admin"), UserController.delete);


const tenant = "/tenant";
const uploadTenant = multer({ storage: tenantStorage });

route.post(`${tenant}/insert`, uploadTenant.single("profile"), authentication, TenantController.create);
route.get(`${tenant}/getAll`, authentication, authorizeByRole("admin"), TenantController.getAll);
route.get(`${tenant}/getOne/:tenant_id`, authentication, TenantController.getById);
route.put(`${tenant}/update/:tenant_id`, uploadTenant.single("profile"), authentication, authorizeByRole("admin"), TenantController.updateById);
route.delete(`${tenant}/delete/:tenant_id`, authentication, authorizeByRole("admin"), TenantController.delete);


const roomtype = "/roomtype";
const uploadRoomType = multer({ storage: roomTypeStorage });

route.post(`${roomtype}/create`, uploadRoomType.single("image"), authentication, authorizeByRole("admin"), RoomTypeController.create);
route.get(`${roomtype}/getAll`, RoomTypeController.getAll);
route.get(`${roomtype}/getOne/:roomtype_id`, RoomTypeController.getById);
route.put(`${roomtype}/update/:roomtype_id`, uploadRoomType.single("image"), authentication, authorizeByRole("admin"), RoomTypeController.updateById);
route.delete(`${roomtype}/delete/:roomtype_id`, authentication, authorizeByRole("admin"), RoomTypeController.delete);


const room = "/room";
const uploadRoom = multer({ storage: roomTypeStorage });

route.post(`${room}/create`, uploadRoom.single("image"), authentication, authorizeByRole("admin"), RoomController.create);
route.get(`${room}/getAll`, RoomController.getAll);
route.get(`${room}/getOne/:room_id`, RoomController.getById);
route.get(`${room}/getStatuses`, RoomController.getOnlyStatus);
route.put(`${room}/update/:room_id`, authentication, authorizeByRole("admin"), RoomController.updateById);
route.delete(`${room}/delete/:room_id`, authentication, authorizeByRole("admin"), RoomController.delete);


const rentalcontract = "/rentalcontract";

route.post(`${rentalcontract}/create`, authentication, RentalContractController.create);
route.get(`${rentalcontract}/getAll`, RentalContractController.getAll);
route.get(`${rentalcontract}/getOne/:rentalcontract_id`, RentalContractController.getById);
route.put(`${rentalcontract}/update/:rentalcontract_id`, authentication, authorizeByRole("admin"), RentalContractController.updateById);
route.delete(`${rentalcontract}/delete/:rentalcontract_id`, authentication, authorizeByRole("admin"), RentalContractController.delete);


const booking = "/booking";

route.post(`${booking}/create`, authentication, BookingController.create);
route.get(`${booking}/getAll`, authentication, authorizeByRole("admin"), BookingController.getAll);
route.get(`${booking}/getOne/:booking_id`, authentication, BookingController.getById);
route.put(`${booking}/update/:booking_id`, authentication, authorizeByRole("admin"), BookingController.updateById);
route.delete(`${booking}/delete/:booking_id`, authentication, authorizeByRole("admin"), BookingController.delete);


const stay = "/stay";

route.post(`${stay}/create`, authentication, StayController.create);
route.get(`${stay}/getAll`, authentication, authorizeByRole("admin"), StayController.getAll);
route.get(`${stay}/getOne/:stay_id`, authentication, StayController.getById);
route.put(`${stay}/update/:stay_id`, authentication, authorizeByRole("admin"), StayController.updateById);
route.delete(`${stay}/delete/:stay_id`, authentication, authorizeByRole("admin"), StayController.delete);


const payment = "/payment";

route.post(`${payment}/create`, authentication, PaymentController.create);
route.get(`${payment}/getAll`, authentication, authorizeByRole("admin"), PaymentController.getAll);
route.get(`${payment}/getOne/:payment_id`, authentication, PaymentController.getById);
route.put(`${payment}/update/:payment_id`, authentication, authorizeByRole("admin"), PaymentController.updateById);
route.delete(`${payment}/delete/:payment_id`, authentication, authorizeByRole("admin"), PaymentController.delete);


const notification = "/notification";

route.post(`${notification}/create`, authentication, NotificationController.create);
route.get(`${notification}/getAll`, authentication, authorizeByRole("admin"), NotificationController.getAll);
route.get(`${notification}/getOne/:notification_id`, authentication, NotificationController.getById);
route.put(`${notification}/update/:notification_id`, authentication, authorizeByRole("admin"), NotificationController.updateById);
route.delete(`${notification}/delete/:notification_id`, authentication, authorizeByRole("admin"), NotificationController.delete);

export default route;
