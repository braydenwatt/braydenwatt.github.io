export const FOOD_MODELS = {
  'beef-stew': {
    name: 'Beef stew', cookware: 'dutch', station: 'burner', diameter: .755, modelDiameter: .59, height: .382,
    description: 'Beef, carrots, potatoes, and green herbs in a red Dutch oven.',
    width: .76, depth: .59, minDiameter: .39, maxDiameter: .78, minHeight: .20, maxHeight: .41,
  },
  'steak-skillet': {
    name: 'Cast-iron steak', cookware: 'skillet', station: 'burner', diameter: .784, modelDiameter: .58, height: .126,
    description: 'Seared steak with garlic, rosemary, and butter in a cast-iron skillet.',
    width: .58, depth: .92, minDiameter: .39, maxDiameter: .80, minHeight: .075, maxHeight: .15,
  },
  margherita: {
    name: 'Margherita pizza', station: 'pizza', diameter: .679, modelDiameter: .617, height: .075,
    description: 'Blistered crust, tomato sauce, mozzarella, and fresh basil.',
    width: .65, depth: .65, minDiameter: .40, maxDiameter: .69,
  },
  spaghetti: {
    name: 'Spaghetti', cookware: 'steel-pot', station: 'burner', preferredRow: 'back', diameter: .65, height: .315,
    description: 'Spaghetti and browned meatballs in tomato sauce with basil and Parmesan.',
    width: .83, depth: .65, minDiameter: .43, maxDiameter: .76, minHeight: .22, maxHeight: .39,
  },
  'stir-fry': {
    name: 'Chicken stir-fry', cookware: 'wok', station: 'burner', preferredRow: 'front', diameter: .65, height: .182,
    description: 'Chicken, broccoli, peppers, and carrots in a carbon-steel wok.',
    width: .65, depth: 1.00, minDiameter: .43, maxDiameter: .75, minHeight: .12, maxHeight: .25,
  },
  shakshuka: {
    name: 'Shakshuka', cookware: 'blue-skillet', station: 'burner', preferredRow: 'front', diameter: .65, height: .115,
    description: 'Three eggs set in tomato sauce with green herbs, served in a blue skillet.',
    width: .65, depth: 1.02, minDiameter: .44, maxDiameter: .75, minHeight: .09, maxHeight: .16,
  },
  'smash-burgers': {
    name: 'Smash burgers', station: 'griddle', diameter: .53, height: .09,
    description: 'Crisp-edged beef patties with melted American cheese and brioche.',
    width: .48, depth: .57, minDiameter: .34, maxDiameter: .63,
  },
  pancakes: {
    name: 'Blueberry pancakes', station: 'griddle', diameter: .52, height: .074,
    description: 'Three golden pancakes studded with blueberries.',
    width: .45, depth: .56, minDiameter: .34, maxDiameter: .63,
  },
  'chocolate-chip-cookies': {
    name: 'Chocolate chip cookies', station: 'oven', diameter: .82, height: .12,
    description: 'Six golden cookies with chunks of chocolate on a baking tray.',
    width: .82, depth: .56, minDiameter: .55, maxDiameter: .88,
  },
};
