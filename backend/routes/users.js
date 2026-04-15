const router = require('express').Router();
const {
  listUsers,
  getUser,
  updateUser,
  deleteUser,
  assignVideo,
} = require('../controllers/userController');
const { authenticate, authorize } = require('../middleware/auth');
const { validate, userUpdateSchema } = require('../middleware/validation');

router.use(authenticate);
router.use(authorize('admin'));

router.get('/', listUsers);
router.get('/:id', getUser);
router.put('/:id', validate(userUpdateSchema), updateUser);
router.delete('/:id', deleteUser);
router.post('/:id/assign-video', assignVideo);

module.exports = router;
