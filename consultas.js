const express = require('express');
const router  = express.Router();
const ctrl    = require('../controllers/consultasController');
const { autenticar, autorizar } = require('../middlewares/auth');

router.use(autenticar);

router.get('/',    ctrl.listar);
router.get('/:id', ctrl.buscarPorId);
router.post('/',   autorizar('admin','recepcionista','paciente'), ctrl.agendar);
router.put('/:id', autorizar('admin','recepcionista','dentista'), ctrl.atualizar);
router.patch('/:id/cancelar', ctrl.cancelar);

module.exports = router;