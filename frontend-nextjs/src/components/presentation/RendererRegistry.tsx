import React from 'react';
import dynamic from 'next/dynamic';

const OverviewComponent = dynamic(() => import('./OverviewComponent'), { ssr: false });
const NotesComponent = dynamic(() => import('./NotesComponent'), { ssr: false });
const MasterComponent = dynamic(() => import('./MasterComponent'), { ssr: false });
const FoundationalComponent = dynamic(() => import('./FoundationalComponent'), { ssr: false });
const FlashcardsComponent = dynamic(() => import('./FlashcardsComponent'), { ssr: false });
const MindmapComponent = dynamic(() => import('./MindmapComponent'), { ssr: false });
const QuizComponent = dynamic(() => import('./QuizComponent'), { ssr: false });
const QuestionPapersComponent = dynamic(() => import('./QuestionPapersComponent'), { ssr: false });

const HindiNotesComponent = dynamic(() => import('./HindiNotesComponent'), { ssr: false });
const HindiMasterComponent = dynamic(() => import('./HindiMasterComponent'), { ssr: false });
const MathsNotesComponent = dynamic(() => import('./MathsNotesComponent'), { ssr: false });
const MathsMasterComponent = dynamic(() => import('./MathsMasterComponent'), { ssr: false });
const ScienceMasterComponent = dynamic(() => import('./ScienceMasterComponent'), { ssr: false });
const Class6MathsMasterComponent = dynamic(() => import('./Class6/Class6MathsMasterComponent'), { ssr: false });
const Class6MathsMindmapComponent = dynamic(() => import('./Class6/Class6MathsMindmapComponent'), { ssr: false });
const Class7UniversalNotesComponent = dynamic(() => import('./Class7/Class7UniversalNotesComponent'), { ssr: false });
const Class7UniversalMasterComponent = dynamic(() => import('./Class7/Class7UniversalMasterComponent'), { ssr: false });

// Dedicated Subject Processing Components
const EnglishOverviewComponent = dynamic(() => import('./english/EnglishOverviewComponent'), { ssr: false });
const EnglishNotesComponent = dynamic(() => import('./english/EnglishNotesComponent'), { ssr: false });
const EnglishFoundationalComponent = dynamic(() => import('./english/EnglishFoundationalComponent'), { ssr: false });
const EnglishMindmapComponent = dynamic(() => import('./english/EnglishMindmapComponent'), { ssr: false });
const EnglishFlashcardsComponent = dynamic(() => import('./english/EnglishFlashcardsComponent'), { ssr: false });
const EnglishQuizComponent = dynamic(() => import('./english/EnglishQuizComponent'), { ssr: false });
const EnglishMasterComponent = dynamic(() => import('./english/EnglishMasterComponent'), { ssr: false });
const EnglishQuestionPapersComponent = dynamic(() => import('./english/EnglishQuestionPapersComponent'), { ssr: false });

const HindiOverviewComponent = dynamic(() => import('./hindi/HindiOverviewComponent'), { ssr: false });
const HindiFoundationalComponent = dynamic(() => import('./hindi/HindiFoundationalComponent'), { ssr: false });
const HindiMindmapComponent = dynamic(() => import('./hindi/HindiMindmapComponent'), { ssr: false });
const HindiFlashcardsComponent = dynamic(() => import('./hindi/HindiFlashcardsComponent'), { ssr: false });
const HindiQuizComponent = dynamic(() => import('./hindi/HindiQuizComponent'), { ssr: false });
const HindiQuestionPapersComponent = dynamic(() => import('./hindi/HindiQuestionPapersComponent'), { ssr: false });

const MathsOverviewComponent = dynamic(() => import('./maths/MathsOverviewComponent'), { ssr: false });
const MathsFoundationalComponent = dynamic(() => import('./maths/MathsFoundationalComponent'), { ssr: false });
const MathsMindmapComponent = dynamic(() => import('./maths/MathsMindmapComponent'), { ssr: false });
const MathsFlashcardsComponent = dynamic(() => import('./maths/MathsFlashcardsComponent'), { ssr: false });
const MathsQuizComponent = dynamic(() => import('./maths/MathsQuizComponent'), { ssr: false });
const MathsQuestionPapersComponent = dynamic(() => import('./maths/MathsQuestionPapersComponent'), { ssr: false });

const ScienceOverviewComponent = dynamic(() => import('./science/ScienceOverviewComponent'), { ssr: false });
const ScienceNotesComponent = dynamic(() => import('./science/ScienceNotesComponent'), { ssr: false });
const ScienceFoundationalComponent = dynamic(() => import('./science/ScienceFoundationalComponent'), { ssr: false });
const ScienceMindmapComponent = dynamic(() => import('./science/ScienceMindmapComponent'), { ssr: false });
const ScienceFlashcardsComponent = dynamic(() => import('./science/ScienceFlashcardsComponent'), { ssr: false });
const ScienceQuizComponent = dynamic(() => import('./science/ScienceQuizComponent'), { ssr: false });
const ScienceQuestionPapersComponent = dynamic(() => import('./science/ScienceQuestionPapersComponent'), { ssr: false });

const SocialOverviewComponent = dynamic(() => import('./social/SocialOverviewComponent'), { ssr: false });
const SocialNotesComponent = dynamic(() => import('./social/SocialNotesComponent'), { ssr: false });
const SocialFoundationalComponent = dynamic(() => import('./social/SocialFoundationalComponent'), { ssr: false });
const SocialMindmapComponent = dynamic(() => import('./social/SocialMindmapComponent'), { ssr: false });
const SocialFlashcardsComponent = dynamic(() => import('./social/SocialFlashcardsComponent'), { ssr: false });
const SocialQuizComponent = dynamic(() => import('./social/SocialQuizComponent'), { ssr: false });
const SocialMasterComponent = dynamic(() => import('./social/SocialMasterComponent'), { ssr: false });
const SocialQuestionPapersComponent = dynamic(() => import('./social/SocialQuestionPapersComponent'), { ssr: false });

export interface RendererResolutionParams {
  grade: string;
  subject: string;
  book: string;
  part: string;
  contentType: string;
  data: any;
}

export interface UnsupportedRendererProps {
  grade: string;
  subject: string;
  book: string;
  part: string;
  contentType: string;
}

export function UnsupportedRendererState({ grade, subject, book, part, contentType }: UnsupportedRendererProps) {
  console.warn(`[RendererRegistry] Unsupported renderer requested for exact identity -> Grade: ${grade}, Subject: ${subject}, Book: ${book}, Part: ${part}, ContentType: ${contentType}`);
  return (
    <div className="p-12 text-center bg-rose-50 border border-rose-200 rounded-3xl space-y-3 shadow-sm">
      <h3 className="text-lg font-black text-rose-900">Unsupported Renderer State</h3>
      <p className="text-xs text-rose-700 font-mono">
        No exact renderer registered for identity: {grade}:{subject}:{book}:{part}:{contentType}
      </p>
    </div>
  );
}

class RendererRegistry {
  private static registry: Map<string, React.ComponentType<any>> = new Map();

  static register(key: string, component: React.ComponentType<any>) {
    this.registry.set(key.toLowerCase(), component);
  }

  static get(key: string): React.ComponentType<any> | undefined {
    return this.registry.get(key.toLowerCase());
  }

  static resolve(params: RendererResolutionParams): React.ReactNode {
    const grade = (params.grade || '').trim().toLowerCase();
    let subject = (params.subject || '').trim().toLowerCase();
    let book = (params.book || '').trim().toLowerCase();
    const part = (params.part || '').trim().toLowerCase();
    const ct = (params.contentType || '').trim().toLowerCase();

    // Subject Normalization Alias Mapping
    if (subject === 'maths') subject = 'mathematics';
    if (subject === 'social') subject = 'social_science';
    if (book === 'maths') book = 'mathematics';
    if (book === 'social') book = 'social_science';

    // Exact key formation: grade:subject:book:part:contentType
    const exactKey = `${grade}:${subject}:${book}:${part}:${ct}`;

    let Component = this.get(exactKey);

    // Dedicated Subject Processing Component Fallback
    if (!Component) {
      if (ct === 'overview') {
        if (subject === 'english') Component = EnglishOverviewComponent;
        else if (subject === 'hindi') Component = HindiOverviewComponent;
        else if (subject === 'mathematics') Component = MathsOverviewComponent;
        else if (subject === 'science') Component = ScienceOverviewComponent;
        else if (subject === 'social_science') Component = SocialOverviewComponent;
        else Component = OverviewComponent;
      }
      else if (ct === 'notes') {
        if (params.data?.m1_zero_omission_notes || ['7', '8', '9'].includes(grade)) Component = Class7UniversalNotesComponent;
        else if (subject === 'hindi') Component = HindiNotesComponent;
        else if (subject === 'mathematics') Component = MathsNotesComponent;
        else if (subject === 'english') Component = EnglishNotesComponent;
        else if (subject === 'science') Component = ScienceNotesComponent;
        else if (subject === 'social_science') Component = SocialNotesComponent;
        else Component = NotesComponent;
      }
      else if (ct === 'master') {
        if (params.data?.m1_zero_omission_notes || params.data?.zero_omission_notes || ['7', '8', '9'].includes(grade)) Component = Class7UniversalMasterComponent;
        else if (grade === '6' && subject === 'mathematics') Component = Class6MathsMasterComponent;
        else if (subject === 'english') Component = EnglishMasterComponent;
        else if (subject === 'hindi') Component = HindiMasterComponent;
        else if (subject === 'mathematics') Component = MathsMasterComponent;
        else if (subject === 'science') Component = ScienceMasterComponent;
        else if (subject === 'social_science') Component = SocialMasterComponent;
        else Component = MasterComponent;
      }
      else if (ct === 'foundational') {
        if (subject === 'english') Component = EnglishFoundationalComponent;
        else if (subject === 'hindi') Component = HindiFoundationalComponent;
        else if (subject === 'mathematics') Component = MathsFoundationalComponent;
        else if (subject === 'science') Component = ScienceFoundationalComponent;
        else if (subject === 'social_science') Component = SocialFoundationalComponent;
        else Component = FoundationalComponent;
      }
      else if (ct === 'flashcards') {
        if (subject === 'english') Component = EnglishFlashcardsComponent;
        else if (subject === 'hindi') Component = HindiFlashcardsComponent;
        else if (subject === 'mathematics') Component = MathsFlashcardsComponent;
        else if (subject === 'science') Component = ScienceFlashcardsComponent;
        else if (subject === 'social_science') Component = SocialFlashcardsComponent;
        else Component = FlashcardsComponent;
      }
      else if (ct === 'mindmaps') {
        if (grade === '6' && subject === 'mathematics') Component = Class6MathsMindmapComponent;
        else if (subject === 'english') Component = EnglishMindmapComponent;
        else if (subject === 'hindi') Component = HindiMindmapComponent;
        else if (subject === 'mathematics') Component = MathsMindmapComponent;
        else if (subject === 'science') Component = ScienceMindmapComponent;
        else if (subject === 'social_science') Component = SocialMindmapComponent;
        else Component = MindmapComponent;
      }
      else if (ct === 'quiz') {
        if (subject === 'english') Component = EnglishQuizComponent;
        else if (subject === 'hindi') Component = HindiQuizComponent;
        else if (subject === 'mathematics') Component = MathsQuizComponent;
        else if (subject === 'science') Component = ScienceQuizComponent;
        else if (subject === 'social_science') Component = SocialQuizComponent;
        else Component = QuizComponent;
      }
      else if (ct === 'question_papers') {
        if (subject === 'english') Component = EnglishQuestionPapersComponent;
        else if (subject === 'hindi') Component = HindiQuestionPapersComponent;
        else if (subject === 'mathematics') Component = MathsQuestionPapersComponent;
        else if (subject === 'science') Component = ScienceQuestionPapersComponent;
        else if (subject === 'social_science') Component = SocialQuestionPapersComponent;
        else Component = QuestionPapersComponent;
      }
    }

    if (!Component) {
      return (
        <UnsupportedRendererState
          grade={params.grade}
          subject={params.subject}
          book={params.book}
          part={params.part}
          contentType={params.contentType}
        />
      );
    }

    // UI-only adapter boundary matching specific component prop contracts
    const extraProps: any = {};
    if (ct === 'quiz') extraProps.quiz = params.data;
    if (ct === 'flashcards') extraProps.flashcards = params.data;
    if (ct === 'notes') extraProps.notes = params.data;
    if (ct === 'master') extraProps.master = params.data;
    if (ct === 'foundational') extraProps.foundational = params.data;
    if (ct === 'mindmaps') extraProps.mindmap = params.data;
    if (ct === 'question_papers') extraProps.questionPapers = params.data;

    return <Component data={params.data} subject={params.subject} {...extraProps} />;
  }

  static getIntrospection(): Array<{ key: string; componentName: string }> {
    const items: Array<{ key: string; componentName: string }> = [];
    this.registry.forEach((comp, key) => {
      items.push({ key, componentName: comp.displayName || comp.name || 'AnonymousComponent' });
    });
    return items;
  }
}

// ==========================================
// EXACT AUTHORITATIVE REGISTRATION MAPPINGS
// ==========================================

// Class 5 Registrations
RendererRegistry.register('5:english:english:main:overview', OverviewComponent);
RendererRegistry.register('5:english:english:main:notes', NotesComponent);
RendererRegistry.register('5:english:english:main:master', MasterComponent);
RendererRegistry.register('5:english:english:main:foundational', FoundationalComponent);
RendererRegistry.register('5:english:english:main:flashcards', FlashcardsComponent);
RendererRegistry.register('5:english:english:main:mindmaps', MindmapComponent);
RendererRegistry.register('5:english:english:main:quiz', QuizComponent);
RendererRegistry.register('5:english:english:main:question_papers', QuestionPapersComponent);

RendererRegistry.register('5:hindi:hindi:main:overview', OverviewComponent);
RendererRegistry.register('5:hindi:hindi:main:notes', HindiNotesComponent);
RendererRegistry.register('5:hindi:hindi:main:master', MasterComponent);
RendererRegistry.register('5:hindi:hindi:main:foundational', FoundationalComponent);
RendererRegistry.register('5:hindi:hindi:main:flashcards', FlashcardsComponent);
RendererRegistry.register('5:hindi:hindi:main:mindmaps', MindmapComponent);
RendererRegistry.register('5:hindi:hindi:main:quiz', QuizComponent);
RendererRegistry.register('5:hindi:hindi:main:question_papers', QuestionPapersComponent);

RendererRegistry.register('5:mathematics:mathematics:main:overview', OverviewComponent);
RendererRegistry.register('5:mathematics:mathematics:main:notes', MathsNotesComponent);
RendererRegistry.register('5:mathematics:mathematics:main:master', MasterComponent);
RendererRegistry.register('5:mathematics:mathematics:main:foundational', FoundationalComponent);
RendererRegistry.register('5:mathematics:mathematics:main:flashcards', FlashcardsComponent);
RendererRegistry.register('5:mathematics:mathematics:main:mindmaps', MindmapComponent);
RendererRegistry.register('5:mathematics:mathematics:main:quiz', QuizComponent);
RendererRegistry.register('5:mathematics:mathematics:main:question_papers', QuestionPapersComponent);

RendererRegistry.register('5:science:science:main:overview', OverviewComponent);
RendererRegistry.register('5:science:science:main:notes', NotesComponent);
RendererRegistry.register('5:science:science:main:master', MasterComponent);
RendererRegistry.register('5:science:science:main:foundational', FoundationalComponent);
RendererRegistry.register('5:science:science:main:flashcards', FlashcardsComponent);
RendererRegistry.register('5:science:science:main:mindmaps', MindmapComponent);
RendererRegistry.register('5:science:science:main:quiz', QuizComponent);
RendererRegistry.register('5:science:science:main:question_papers', QuestionPapersComponent);

// Class 6 Registrations
RendererRegistry.register('6:english:english:main:overview', OverviewComponent);
RendererRegistry.register('6:english:english:main:notes', NotesComponent);
RendererRegistry.register('6:english:english:main:master', MasterComponent);
RendererRegistry.register('6:english:english:main:foundational', FoundationalComponent);
RendererRegistry.register('6:english:english:main:flashcards', FlashcardsComponent);
RendererRegistry.register('6:english:english:main:mindmaps', MindmapComponent);
RendererRegistry.register('6:english:english:main:quiz', QuizComponent);
RendererRegistry.register('6:english:english:main:question_papers', QuestionPapersComponent);

RendererRegistry.register('6:hindi:hindi:main:overview', OverviewComponent);
RendererRegistry.register('6:hindi:hindi:main:notes', HindiNotesComponent);
RendererRegistry.register('6:hindi:hindi:main:master', MasterComponent);
RendererRegistry.register('6:hindi:hindi:main:foundational', FoundationalComponent);
RendererRegistry.register('6:hindi:hindi:main:flashcards', FlashcardsComponent);
RendererRegistry.register('6:hindi:hindi:main:mindmaps', MindmapComponent);
RendererRegistry.register('6:hindi:hindi:main:quiz', QuizComponent);
RendererRegistry.register('6:hindi:hindi:main:question_papers', QuestionPapersComponent);

RendererRegistry.register('6:mathematics:mathematics:main:overview', OverviewComponent);
RendererRegistry.register('6:mathematics:mathematics:main:notes', MathsNotesComponent);
RendererRegistry.register('6:mathematics:mathematics:main:master', Class6MathsMasterComponent);
RendererRegistry.register('6:mathematics:mathematics:main:foundational', FoundationalComponent);
RendererRegistry.register('6:mathematics:mathematics:main:flashcards', FlashcardsComponent);
RendererRegistry.register('6:mathematics:mathematics:main:mindmaps', Class6MathsMindmapComponent);
RendererRegistry.register('6:mathematics:mathematics:main:quiz', QuizComponent);
RendererRegistry.register('6:mathematics:mathematics:main:question_papers', QuestionPapersComponent);

RendererRegistry.register('6:science:science:main:overview', OverviewComponent);
RendererRegistry.register('6:science:science:main:notes', NotesComponent);
RendererRegistry.register('6:science:science:main:master', MasterComponent);
RendererRegistry.register('6:science:science:main:foundational', FoundationalComponent);
RendererRegistry.register('6:science:science:main:flashcards', FlashcardsComponent);
RendererRegistry.register('6:science:science:main:mindmaps', MindmapComponent);
RendererRegistry.register('6:science:science:main:quiz', QuizComponent);
RendererRegistry.register('6:science:science:main:question_papers', QuestionPapersComponent);

RendererRegistry.register('6:social_science:social_science:main:overview', OverviewComponent);
RendererRegistry.register('6:social_science:social_science:main:notes', NotesComponent);
RendererRegistry.register('6:social_science:social_science:main:master', MasterComponent);
RendererRegistry.register('6:social_science:social_science:main:foundational', FoundationalComponent);
RendererRegistry.register('6:social_science:social_science:main:flashcards', FlashcardsComponent);
RendererRegistry.register('6:social_science:social_science:main:mindmaps', MindmapComponent);
RendererRegistry.register('6:social_science:social_science:main:quiz', QuizComponent);
RendererRegistry.register('6:social_science:social_science:main:question_papers', QuestionPapersComponent);

// Class 7 Registrations
RendererRegistry.register('7:english:english:main:overview', OverviewComponent);
RendererRegistry.register('7:english:english:main:notes', Class7UniversalNotesComponent);
RendererRegistry.register('7:english:english:main:master', Class7UniversalMasterComponent);
RendererRegistry.register('7:english:english:main:foundational', FoundationalComponent);
RendererRegistry.register('7:english:english:main:flashcards', FlashcardsComponent);
RendererRegistry.register('7:english:english:main:mindmaps', MindmapComponent);
RendererRegistry.register('7:english:english:main:quiz', QuizComponent);
RendererRegistry.register('7:english:english:main:question_papers', QuestionPapersComponent);

RendererRegistry.register('7:hindi:hindi:main:overview', OverviewComponent);
RendererRegistry.register('7:hindi:hindi:main:notes', HindiNotesComponent);
RendererRegistry.register('7:hindi:hindi:main:master', Class7UniversalMasterComponent);
RendererRegistry.register('7:hindi:hindi:main:foundational', FoundationalComponent);
RendererRegistry.register('7:hindi:hindi:main:flashcards', FlashcardsComponent);
RendererRegistry.register('7:hindi:hindi:main:mindmaps', MindmapComponent);
RendererRegistry.register('7:hindi:hindi:main:quiz', QuizComponent);
RendererRegistry.register('7:hindi:hindi:main:question_papers', QuestionPapersComponent);

RendererRegistry.register('7:science:science:main:overview', OverviewComponent);
RendererRegistry.register('7:science:science:main:notes', Class7UniversalNotesComponent);
RendererRegistry.register('7:science:science:main:master', Class7UniversalMasterComponent);
RendererRegistry.register('7:science:science:main:foundational', FoundationalComponent);
RendererRegistry.register('7:science:science:main:flashcards', FlashcardsComponent);
RendererRegistry.register('7:science:science:main:mindmaps', MindmapComponent);
RendererRegistry.register('7:science:science:main:quiz', QuizComponent);
RendererRegistry.register('7:science:science:main:question_papers', QuestionPapersComponent);

RendererRegistry.register('7:mathematics:maths_i:part1:overview', OverviewComponent);
RendererRegistry.register('7:mathematics:maths_i:part1:notes', Class7UniversalNotesComponent);
RendererRegistry.register('7:mathematics:maths_i:part1:master', Class7UniversalMasterComponent);
RendererRegistry.register('7:mathematics:maths_i:part1:foundational', FoundationalComponent);
RendererRegistry.register('7:mathematics:maths_i:part1:flashcards', FlashcardsComponent);
RendererRegistry.register('7:mathematics:maths_i:part1:mindmaps', MindmapComponent);
RendererRegistry.register('7:mathematics:maths_i:part1:quiz', QuizComponent);
RendererRegistry.register('7:mathematics:maths_i:part1:question_papers', QuestionPapersComponent);

RendererRegistry.register('7:mathematics:maths_ii:part2:overview', OverviewComponent);
RendererRegistry.register('7:mathematics:maths_ii:part2:notes', Class7UniversalNotesComponent);
RendererRegistry.register('7:mathematics:maths_ii:part2:master', Class7UniversalMasterComponent);
RendererRegistry.register('7:mathematics:maths_ii:part2:foundational', FoundationalComponent);
RendererRegistry.register('7:mathematics:maths_ii:part2:flashcards', FlashcardsComponent);
RendererRegistry.register('7:mathematics:maths_ii:part2:mindmaps', MindmapComponent);
RendererRegistry.register('7:mathematics:maths_ii:part2:quiz', QuizComponent);
RendererRegistry.register('7:mathematics:maths_ii:part2:question_papers', QuestionPapersComponent);

RendererRegistry.register('7:social_science:social_i:part1:overview', OverviewComponent);
RendererRegistry.register('7:social_science:social_i:part1:notes', Class7UniversalNotesComponent);
RendererRegistry.register('7:social_science:social_i:part1:master', Class7UniversalMasterComponent);
RendererRegistry.register('7:social_science:social_i:part1:foundational', FoundationalComponent);
RendererRegistry.register('7:social_science:social_i:part1:flashcards', FlashcardsComponent);
RendererRegistry.register('7:social_science:social_i:part1:mindmaps', MindmapComponent);
RendererRegistry.register('7:social_science:social_i:part1:quiz', QuizComponent);
RendererRegistry.register('7:social_science:social_i:part1:question_papers', QuestionPapersComponent);

RendererRegistry.register('7:social_science:social_ii:part2:overview', OverviewComponent);
RendererRegistry.register('7:social_science:social_ii:part2:notes', Class7UniversalNotesComponent);
RendererRegistry.register('7:social_science:social_ii:part2:master', Class7UniversalMasterComponent);
RendererRegistry.register('7:social_science:social_ii:part2:foundational', FoundationalComponent);
RendererRegistry.register('7:social_science:social_ii:part2:flashcards', FlashcardsComponent);
RendererRegistry.register('7:social_science:social_ii:part2:mindmaps', MindmapComponent);
RendererRegistry.register('7:social_science:social_ii:part2:quiz', QuizComponent);
RendererRegistry.register('7:social_science:social_ii:part2:question_papers', QuestionPapersComponent);

export default RendererRegistry;
