const knex = require("../db");

async function createUser(user) {
  // user: { id, email, username, password, role, first_name, last_name, status }
  return knex("users")
    .insert(user)
    .returning(["id", "email", "username", "role", "status", "created_at"]);
}

async function findByEmail(email) {
  return knex("users").where({ email }).first();
}

async function findById(id) {
  return knex("users").where({ id }).first();
}

async function activateUser(id) {
  return knex("users")
    .where({ id })
    .update({ status: "active", updated_at: knex.fn.now() });
}

module.exports = { createUser, findByEmail, findById, activateUser };
