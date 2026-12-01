const authService = require('../services/authService');

exports.registro = async (req, res, next) => {
  try { res.status(201).json(await authService.registrar(req.datos)); } catch (e) { next(e); }
};

exports.login = async (req, res, next) => {
  try { res.json(await authService.iniciarSesion(req.datos)); } catch (e) { next(e); }
};

