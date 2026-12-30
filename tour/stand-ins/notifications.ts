// The tour never asks for permission to send notifications.
export const areNotificationsAllowed = () => false;
export const requestNotificationPermission = async () => false;
export const checkDueReminders = async () => {};
export const forgetLocalData = async () => sessionStorage.clear();
