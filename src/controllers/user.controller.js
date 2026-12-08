import * as userService from '../services/user.service.js';

export async function list(req, res) {
  res.json({ data: await userService.listUsers() });
}

export async function updateRole(req, res) {
  const user = await userService.updateUserRole(req.valid.params.id, req.valid.body.role, req.user.id);
  res.json({ data: user });
}
