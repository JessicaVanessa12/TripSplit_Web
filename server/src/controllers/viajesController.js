const Viaje = require('../models/viaje');
const usuarioService = require('../services/usuarioService');

exports.crear = async (req, res, next) => {
  try { res.status(201).json(await Viaje.crear(req.datos, req.usuario.id)); } catch (e) { next(e); }
};
exports.listar = async (req, res, next) => {
  try { res.json(await Viaje.listarDeUsuario(req.usuario.id)); } catch (e) { next(e); }
};
exports.detalle = async (req, res, next) => {
  try {
    const v = await Viaje.buscarPorId(req.params.id);
    res.json({ ...v, rol: req.rol, participantes: await Viaje.participantes(v.id) });
  } catch (e) { next(e); }
};
exports.agregarParticipante = async (req, res, next) => {
  try {
    const u = await usuarioService.buscarPorCorreo(req.datos.correo);
    await Viaje.agregarParticipante(req.params.id, u.id);
    res.status(201).json({ ...u, rol: 'participante' });  } catch (e) { next(e); }
};
exports.retirarParticipante = async (req, res, next) => {
  try {
    if (!(await Viaje.retirarParticipante(req.params.id, req.params.usuarioId)))
      return res.status(404).json({ error: 'Participante no encontrado (el organizador no se puede retirar)' });
    res.status(204).end();
  } catch (e) { next(e); }
};
