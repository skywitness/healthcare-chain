// The component map for MDX bodies: authors use these tags without imports (docs/CONTENT-GUIDE.md §3).
import Term from './Term.astro';
import Cite from './Cite.astro';
import CompanyChip from './CompanyChip.astro';
import DrugChip from './DrugChip.astro';
import DiseaseLink from './DiseaseLink.astro';
import SegmentChip from './SegmentChip.astro';
import LearnLink from './LearnLink.astro';
import Callout from './Callout.astro';
import DeepDive from './DeepDive.astro';
import LevelSection from './LevelSection.astro';
import FlowSteps from './FlowSteps.astro';
import Compare from './Compare.astro';
import StatGrid from './StatGrid.astro';
import ConditionLink from './ConditionLink.astro';
import GeneLink from './GeneLink.astro';
import TopicLink from './TopicLink.astro';
import Plate from '../plates/PlateIfReady.astro';
import Scene from '../scene/SceneIfReady.astro';

export const mdxComponents = {
  Term, Cite, CompanyChip, DrugChip, DiseaseLink, SegmentChip, LearnLink, Callout, DeepDive, LevelSection, FlowSteps, Compare, StatGrid, Plate, Scene, ConditionLink, GeneLink, TopicLink,
} as const;
