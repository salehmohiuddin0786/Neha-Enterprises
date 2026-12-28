"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.changeColumn("accounting_event_outbox", "status", {
      type: Sequelize.ENUM("pending", "processing", "processed", "posted", "failed", "dead_letter"),
      allowNull: false,
      defaultValue: "pending",
    });
  },

  async down() {
    throw new Error("Destructive down() migration is prohibited by Neha Enterprises database safety policy.");
  },
};
