/** Every DOI here was checked against Crossref. */
export interface Reference {
  id: string;
  topic: 'Anatomy' | 'Attention and control' | 'Reward and habit' | 'Sleep' | 'Digital behaviour';
  authors: string;
  year: number;
  title: string;
  journal: string;
  doi: string;
  takeaway: string;
}

const r = (id: string, topic: Reference['topic'], authors: string, year: number, title: string, journal: string, doi: string, takeaway: string): Reference =>
  ({ id, topic, authors, year, title, journal, doi, takeaway });

export const REFERENCES: Reference[] = [
  r('desikan', 'Anatomy', 'Desikan et al.', 2006, 'An automated labeling system for subdividing the human cerebral cortex on MRI scans into gyral based regions of interest', 'NeuroImage', '10.1016/j.neuroimage.2006.01.021', 'The atlas behind the cortical region boundaries in this viewer.'),
  r('miller', 'Attention and control', 'Miller & Cohen', 2001, 'An integrative theory of prefrontal cortex function', 'Annual Review of Neuroscience', '10.1146/annurev.neuro.24.1.167', 'Proposes that the prefrontal cortex maintains goals that bias processing elsewhere.'),
  r('corbetta', 'Attention and control', 'Corbetta & Shulman', 2002, 'Control of goal-directed and stimulus-driven attention in the brain', 'Nature Reviews Neuroscience', '10.1038/nrn755', 'Describes partly separate networks for chosen and captured attention.'),
  r('botvinick', 'Attention and control', 'Botvinick et al.', 2001, 'Conflict monitoring and cognitive control', 'Psychological Review', '10.1037/0033-295X.108.3.624', 'Links the anterior cingulate to detecting response conflict.'),
  r('stroop', 'Attention and control', 'Stroop', 1935, 'Studies of interference in serial verbal reactions', 'Journal of Experimental Psychology', '10.1037/h0054651', 'The original colour-word interference experiments.'),
  r('monsell', 'Attention and control', 'Monsell', 2003, 'Task switching', 'Trends in Cognitive Sciences', '10.1016/S1364-6613(03)00028-7', 'Reviews why responses are slower and less accurate after switching tasks.'),
  r('rubinstein', 'Attention and control', 'Rubinstein, Meyer & Evans', 2001, 'Executive control of cognitive processes in task switching', 'J. Exp. Psychology: Human Perception and Performance', '10.1037/0096-1523.27.4.763', 'Measures the time cost of switching between rules.'),
  r('baddeley', 'Attention and control', 'Baddeley', 2003, 'Working memory: looking back and looking forward', 'Nature Reviews Neuroscience', '10.1038/nrn1201', 'Overview of the systems that hold information briefly in mind.'),
  r('schultz', 'Reward and habit', 'Schultz, Dayan & Montague', 1997, 'A neural substrate of prediction and reward', 'Science', '10.1126/science.275.5306.1593', 'Dopamine neuron activity tracks errors in predicting reward, not pleasure itself.'),
  r('haber', 'Reward and habit', 'Haber & Knutson', 2009, 'The reward circuit: linking primate anatomy and human imaging', 'Neuropsychopharmacology', '10.1038/npp.2009.129', 'Maps the circuit connecting ventral striatum, prefrontal and cingulate cortex.'),
  r('wood', 'Reward and habit', 'Wood & Rünger', 2016, 'Psychology of habit', 'Annual Review of Psychology', '10.1146/annurev-psych-122414-033417', 'Habits are cued by context and depend less on current goals.'),
  r('krause', 'Sleep', 'Krause et al.', 2017, 'The sleep-deprived human brain', 'Nature Reviews Neuroscience', '10.1038/nrn.2017.55', 'Reviews effects of sleep loss on attention, memory, reward and emotion.'),
  r('lim', 'Sleep', 'Lim & Dinges', 2010, 'A meta-analysis of the impact of short-term sleep deprivation on cognitive variables', 'Psychological Bulletin', '10.1037/a0018883', 'Sustained attention is among the most affected abilities.'),
  r('yoo', 'Sleep', 'Yoo et al.', 2007, 'The human emotional brain without sleep: a prefrontal amygdala disconnect', 'Current Biology', '10.1016/j.cub.2007.08.007', 'The title reports a disrupted prefrontal-amygdala connection without sleep. Only the title could be checked.'),
  r('sharma', 'Digital behaviour', 'Sharma, Lee & Johnson', 2022, 'The dark at the end of the tunnel: doomscrolling on social media newsfeeds', 'Technology, Mind, and Behavior', '10.1037/tmb0000059', 'Develops a measure of doomscrolling. It is a self-report study, not brain imaging.'),
  r('ophir', 'Digital behaviour', 'Ophir, Nass & Wagner', 2009, 'Cognitive control in media multitaskers', 'PNAS', '10.1073/pnas.0903620106', 'Found a correlation with distractibility. Later work has had mixed results.'),
];

export const LIMITATIONS = [
  'Educational model only. Not for diagnosis or any clinical use.',
  'The anatomy is one unnamed person, averaged over 12 scans. It is not a population atlas.',
  'Boundaries come from automatic surface reconstruction and have not been checked by an expert here.',
  'Isolated cortical volumes are reconstructed between the outer and inner surfaces. Their side walls are built to join the two and are not anatomical boundaries.',
  'Some volumes were rebuilt from minimally repaired source surfaces, and small folds can show as ridges.',
  'Highlighted regions show where research has focused. They are not measurements or predictions of activity.',
  'Behaviour involves distributed networks. No single region causes attention, habit or scrolling.',
  'There is no direct brain-imaging model of doomscrolling; that scenario draws on related reward, habit and attention research.',
  'Browser experiments have uncontrolled timing and hardware. Scores are not comparable with laboratory norms.',
];
