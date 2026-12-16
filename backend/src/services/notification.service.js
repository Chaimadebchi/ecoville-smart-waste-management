const Notification = require('../models/Notification');
const Role = require('../models/Role');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const { USER_STATUSES } = require('../constants/roles');
const { assertValidObjectId, parsePagination } = require('../utils/validation');

const createNotification = async ({
  destinataireId,
  type = 'systeme',
  titre,
  message,
  lienRessource = '',
}) => {
  if (!destinataireId || !titre || !message) return null;
  return Notification.create({
    destinataireId,
    type,
    titre: String(titre).trim(),
    message: String(message).trim(),
    lienRessource: String(lienRessource || '').trim(),
  });
};

const notifyRoles = async (roleCodes = [], { type = 'systeme', titre, message, lienRessource = '' }) => {
  if (!Array.isArray(roleCodes) || roleCodes.length === 0 || !titre || !message) {
    return [];
  }
  const roles = await Role.find({ code: { $in: roleCodes } }).select('_id').lean();
  const roleIds = roles.map((r) => r._id);
  if (roleIds.length === 0) return [];

  const recipients = await User.find({
    roleId: { $in: roleIds },
    statut: USER_STATUSES.ACTIF,
  })
    .select('_id')
    .lean();

  if (recipients.length === 0) return [];

  const docs = recipients.map((u) => ({
    destinataireId: u._id,
    type,
    titre: String(titre).trim(),
    message: String(message).trim(),
    lienRessource: String(lienRessource || '').trim(),
  }));

  return Notification.insertMany(docs);
};

const listMyNotifications = async (userId, query = {}) => {
  const { page, limit, skip } = parsePagination(query);
  const filter = { destinataireId: userId };

  if (query.lue !== undefined && query.lue !== '') {
    filter.lue = String(query.lue).toLowerCase() === 'true';
  }
  if (query.type) {
    filter.type = String(query.type).trim().toLowerCase();
  }

  const [notifications, total, unreadCount] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Notification.countDocuments(filter),
    Notification.countDocuments({ destinataireId: userId, lue: false }),
  ]);

  return {
    notifications,
    unreadCount,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

const markAsRead = async (notificationId, userId) => {
  assertValidObjectId(notificationId, 'Identifiant notification');

  const notif = await Notification.findById(notificationId);
  if (!notif) {
    throw new AppError('Notification introuvable.', 404);
  }
  if (notif.destinataireId.toString() !== userId) {
    throw new AppError("Accès refusé : cette notification ne vous appartient pas.", 403);
  }

  if (!notif.lue) {
    notif.lue = true;
    await notif.save();
  }
  return notif;
};

const markAllAsRead = async (userId) => {
  const result = await Notification.updateMany(
    { destinataireId: userId, lue: false },
    { $set: { lue: true } }
  );
  return { modifiedCount: result.modifiedCount || 0 };
};

module.exports = {
  createNotification,
  notifyRoles,
  listMyNotifications,
  markAsRead,
  markAllAsRead,
};
