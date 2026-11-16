const isEmail = (v) => /^\S+@\S+\.\S+$/.test(v || '');

module.exports = { isEmail };
