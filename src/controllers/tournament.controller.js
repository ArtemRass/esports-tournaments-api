import * as tournamentService from '../services/tournament.service.js';

export async function list(req, res) {
  res.json(await tournamentService.listTournaments(req.valid.query));
}

export async function getById(req, res) {
  res.json({ data: await tournamentService.getTournamentById(req.valid.params.id) });
}

export async function create(req, res) {
  const tournament = await tournamentService.createTournament(req.valid.body, req.user.id);
  res.status(201).json({ data: tournament });
}

export async function update(req, res) {
  const tournament = await tournamentService.updateTournament(req.valid.params.id, req.valid.body);
  res.json({ data: tournament });
}

export async function remove(req, res) {
  await tournamentService.deleteTournament(req.valid.params.id);
  res.status(204).end();
}

export async function participants(req, res) {
  res.json({ data: await tournamentService.getParticipants(req.valid.params.id) });
}

export async function results(req, res) {
  res.json({ data: await tournamentService.getResults(req.valid.params.id) });
}
