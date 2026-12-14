import React from 'react';

import OverviewComponent from './OverviewComponent';
import NotesComponent from './NotesComponent';
import MasterComponent from './MasterComponent';
import FoundationalComponent from './FoundationalComponent';
import FlashcardsComponent from './FlashcardsComponent';
import MindmapComponent from './MindmapComponent';
import QuizComponent from './QuizComponent';
import QuestionPapersComponent from './QuestionPapersComponent';

import HindiNotesComponent from './HindiNotesComponent';
import HindiMasterComponent from './HindiMasterComponent';
import MathsNotesComponent from './MathsNotesComponent';
import MathsMasterComponent from './MathsMasterComponent';
import ScienceMasterComponent from './ScienceMasterComponent';
import Class6MathsMasterComponent from './Class6/Class6MathsMasterComponent';
import Class6MathsMindmapComponent from './Class6/Class6MathsMindmapComponent';
import Class7UniversalNotesComponent from './Class7/Class7UniversalNotesComponent';
import Class7UniversalMasterComponent from './Class7/Class7UniversalMasterComponent';

// Dedicated Subject Processing Components
import EnglishOverviewComponent from './english/EnglishOverviewComponent';
import EnglishNotesComponent from './english/EnglishNotesComponent';
import EnglishFoundationalComponent from './english/EnglishFoundationalComponent';
import EnglishMindmapComponent from './english/EnglishMindmapComponent';
import EnglishFlashcardsComponent from './english/EnglishFlashcardsComponent';
import EnglishQuizComponent from './english/EnglishQuizComponent';
import EnglishMasterComponent from './english/EnglishMasterComponent';
import EnglishQuestionPapersComponent from './english/EnglishQuestionPapersComponent';

import HindiOverviewComponent from './hindi/HindiOverviewComponent';
import HindiFoundationalComponent from './hindi/HindiFoundationalComponent';
import HindiMindmapComponent from './hindi/HindiMindmapComponent';
import HindiFlashcardsComponent from './hindi/HindiFlashcardsComponent';
import HindiQuizComponent from './hindi/HindiQuizComponent';
import HindiQuestionPapersComponent from './hindi/HindiQuestionPapersComponent';

import MathsOverviewComponent from './maths/MathsOverviewComponent';
import MathsFoundationalComponent from './maths/MathsFoundationalComponent';
import MathsMindmapComponent from './maths/MathsMindmapComponent';
import MathsFlashcardsComponent from './maths/MathsFlashcardsComponent';
import MathsQuizComponent from './maths/MathsQuizComponent';
import MathsQuestionPapersComponent from './maths/MathsQuestionPapersComponent';

import ScienceOverviewComponent from './science/ScienceOverviewComponent';
import ScienceNotesComponent from './science/ScienceNotesComponent';
import ScienceFoundationalComponent from './science/ScienceFoundationalComponent';
import ScienceMindmapComponent from './science/ScienceMindmapComponent';
import ScienceFlashcardsComponent from './science/ScienceFlashcardsComponent';
import ScienceQuizComponent from './science/ScienceQuizComponent';
import ScienceQuestionPapersComponent from './science/ScienceQuestionPapersComponent';

import SocialOverviewComponent from './social/SocialOverviewComponent';
import SocialNotesComponent from './social/SocialNotesComponent';
import SocialFoundationalComponent from './social/SocialFoundationalComponent';
import SocialMindmapComponent from './social/SocialMindmapComponent';
import SocialFlashcardsComponent from './social/SocialFlashcardsComponent';
import SocialQuizComponent from './social/SocialQuizComponent';
import SocialMasterComponent from './social/SocialMasterComponent';
import SocialQuestionPapersComponent from './social/SocialQuestionPapersComponent';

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

export default RendererRegistry;
