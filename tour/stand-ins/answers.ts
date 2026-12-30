// The app asks Gemini. The tour has no AI: these answers were written by hand for the sample
// photos, in the same shape, so the app's own pages can show them.
import type { DetectPlantDiseaseOutput } from '../../src/ai/flows/detect-plant-disease';
import type { IdentifyPlantOutput } from '../../src/ai/flows/identify-plant';
import { chosenPhoto } from './gallery';

const thinking = () => new Promise((done) => setTimeout(done, 1200));

const PLANTS: Record<string, IdentifyPlantOutput> = {
  '736230': {
    commonName: 'Garden rose',
    scientificName: 'Rosa hybrid',
    detailedAnalysis: 'Many layers of soft pink petals, and leaves made of smaller leaflets with toothed edges.',
    careTips: '- Water at the base in the morning, so the leaves stay dry\n- Cut off old flowers to get new ones\n- Prune in late winter\n- Wear gloves, because the stems have thorns',
    lightRequirements: 'At least 6 hours of sun a day.',
    waterRequirements: 'A deep watering once or twice a week. More in hot weather.',
    soilPreferences: 'Rich soil that lets water drain.',
    suitableLocations: 'Outdoors in a garden bed or a large pot.',
    growthHabit: 'An upright shrub.',
    lifespan: 'Many years with regular care.',
    ecosystemImpact: 'Flowers with this many petals give bees less pollen than single ones.',
  },
  '1470171': {
    commonName: 'Mixed succulents',
    scientificName: 'Several species, probably including Echeveria',
    detailedAnalysis: 'Thick leaves in the shape of a rose, in several small pots. Each pot holds a different plant, so take one photo of each for a better answer.',
    careTips: '- Let the soil dry fully before you water\n- Use a pot with a hole\n- Turn the pots now and then',
    lightRequirements: 'Bright light for most of the day.',
    waterRequirements: 'About every two weeks, and less in winter.',
    soilPreferences: 'Cactus mix that dries quickly.',
    suitableLocations: 'A sunny window. Most do not survive frost.',
    growthHabit: '',
    lifespan: '',
    ecosystemImpact: '',
  },
  '1459495': {
    commonName: 'Unknown Plant',
    scientificName: '',
    detailedAnalysis: 'This is a large tree with light green leaves, but the leaves are too far away to tell which one. Try a close photo of one leaf.',
    careTips: '',
    lightRequirements: '',
    waterRequirements: '',
    soilPreferences: '',
    suitableLocations: '',
    growthHabit: '',
    lifespan: '',
    ecosystemImpact: '',
  },
};

const CHECKS: Record<string, DetectPlantDiseaseOutput> = {
  '6597437': {
    diseaseDetected: false,
    diseaseName: '',
    detectedPlant: 'Swiss cheese plant (Monstera deliciosa)',
    quickSummary: 'This plant is toxic to people and pets if chewed. The leaves are evenly green, and the holes in them are normal for this plant.',
    plantCondition: 'No spots, pests or yellow leaves can be seen in this photo.',
    careInstructions: 'Bright light without direct sun. Water when the top of the soil is dry.',
    prevention: '- Wipe dust off the leaves\n- Look under the leaves for insects now and then',
  },
  'rose-leaf.jpg': {
    diseaseDetected: true,
    diseaseName: 'Black spot',
    detectedPlant: 'Rose',
    quickSummary: 'Medium urgency. Black spot is a common fungus on roses. It weakens the plant when many leaves fall, but it is usually manageable.',
    plantCondition: 'Dark spots on the leaf, with yellow around them.',
    symptoms: 'Round black spots with uneven edges.\nYellow areas around the spots.',
    causes: 'The fungus Diplocarpon rosae.\n- It spreads when water splashes from leaf to leaf\n- It grows when leaves stay wet for hours',
    recommendedActions: 'Remove: Pick off the leaves with spots, and any on the ground. Do not compost them.\nWater: Water the soil, not the leaves, in the morning.\nWatch: Check new leaves every week.',
    treatments: 'Without chemicals: Remove sick leaves and give the plant more air.\nFungicide: Use a type made for black spot on roses. Follow the product label and ask a local expert first.',
    careInstructions: 'Keep the soil moist but not wet, and give at least 6 hours of sun.',
    prevention: '- Leave space between plants\n- Choose roses that resist black spot\n- Clear fallen leaves in autumn',
    ecosystemImpact: 'It can spread to other roses nearby. It does not infect other kinds of plants.',
  },
  'blurry.jpg': {
    failed: true,
    diseaseDetected: false,
    diseaseName: '',
    plantCondition: 'Not analysed',
    quickSummary: 'The photo is too blurry to see the leaves. Try a sharp, well-lit photo of the affected leaves.',
  },
};

const key = (photoUrl: string) => /photos\/(\d+)/.exec(photoUrl)?.[1] ?? chosenPhoto();

export async function identifyPlant({ photoUrl }: { photoUrl: string; idToken?: string }): Promise<IdentifyPlantOutput> {
  await thinking();
  return PLANTS[key(photoUrl)] ?? { ...PLANTS['1459495'], commonName: 'Photo not analysed', detailedAnalysis: 'This tour has answers only for the three sample photos on this page.', failed: true };
}

export async function detectPlantDisease({ photoUrl }: { photoUrl: string; idToken?: string }): Promise<DetectPlantDiseaseOutput> {
  await thinking();
  return CHECKS[key(photoUrl)];
}
