import * as registrationService from '../services/registration.service.js';

export async function create(req, res) {
  const registration = await registrationService.createRegistration(
    req.valid.params.id,
    req.user.id, // владелец — только из проверенного JWT
    req.valid.body,
  );
  res.status(201).json({ data: registration });
}

export async function listMy(req, res) {
  res.json({ data: await registrationService.listMyRegistrations(req.user.id) });
}

export async function listAll(req, res) {
  res.json({ data: await registrationService.listRegistrations(req.valid.query) });
}

export async function updateStatus(req, res) {
  const registration = await registrationService.updateRegistrationStatus(req.valid.params.id, req.valid.body.status);
  res.json({ data: registration });
}

export async function remove(req, res) {
  await registrationService.deleteRegistration(req.valid.params.id, req.user);
  res.status(204).end();
}

export async function setResult(req, res) {
  const { result, created } = await registrationService.setResult(req.valid.params.id, req.valid.body);
  res.status(created ? 201 : 200).json({ data: result });
}

export async function removeResult(req, res) {
  await registrationService.deleteResult(req.valid.params.id);
  res.status(204).end();
}
