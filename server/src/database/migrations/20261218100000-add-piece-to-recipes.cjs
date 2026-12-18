'use strict';

// « Une part, c'est… 3 pancakes » : facultatif, pour les recettes qu'on compte à la pièce.
// Les deux colonnes sont remplies ensemble ou laissées vides ensemble (vérifié par l'API).

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('recipes', 'pieces_per_serving', {
      type: Sequelize.DECIMAL(6, 2),
      allowNull: true,
    });
    await queryInterface.addColumn('recipes', 'piece_name', {
      type: Sequelize.STRING(40),
      allowNull: true,
    });
  },

  async down(queryInterface) {
    await queryInterface.removeColumn('recipes', 'piece_name');
    await queryInterface.removeColumn('recipes', 'pieces_per_serving');
  },
};
