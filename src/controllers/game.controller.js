import * as gameService from '../services/game.service.js';

export async function list(req, res) {
  res.json({ data: await gameService.listGames() });
}

export async function getById(req, res) {
  res.json({ data: await gameService.getGameById(req.valid.params.id) });
}

export async function create(req, res) {
  const game = await gameService.createGame(req.valid.body);
  res.status(201).json({ data: game });
}

export async function update(req, res) {
  const game = await gameService.updateGame(req.valid.params.id, req.valid.body);
  res.json({ data: game });
}

export async function remove(req, res) {
  await gameService.deleteGame(req.valid.params.id);
  res.status(204).end();
}
