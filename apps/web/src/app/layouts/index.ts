export function loadPublicLayout() {
  return import('./public').then((module) => module.PublicLayout);
}

export function loadLoginLayout() {
  return import('./login').then((module) => module.LoginLayout);
}

export function loadPrivateLayout() {
  return import('./private').then((module) => module.PrivateLayout);
}
