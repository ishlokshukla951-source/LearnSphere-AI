import { useEffect, useState, type FormEvent } from 'react';
import { Loader2, Plus, RotateCw, Shuffle, Trash2 } from 'lucide-react';
import { callAiEndpoint } from '../../lib/aiClient';
import { deleteDeckCard, loadDeckCards, saveDeckCard } from '../../data/firestoreService';
import { scheduleNextSm2Review, type ReviewQuality } from '../../lib/spacedRepetition';
import { safeId } from '../../lib/firebase';
import type { Flashcard, FlashcardDeck, StudyMaterial, TutorLanguage } from '../../types';
import { useToast } from '../ToastProvider';

const PREVIEW_CARDS: Flashcard[] = [
  { id: 'pc1', ownerUid: 'preview', front: 'State the Integration by Parts formula.', back: '∫ u dv = u·v − ∫ v du', hint: 'Reversed product rule', intervalDays: 1, easeFactor: 2.5, repetitions: 0, lastResult: 'new' },
  { id: 'pc2', ownerUid: 'preview', front: 'What does LIATE stand for?', back: 'Logarithmic, Inverse trig, Algebraic, Trigonometric, Exponential', hint: 'Priority order for choosing u', intervalDays: 2, easeFactor: 2.5, repetitions: 1, lastResult: 'good' },
  { id: 'pc3', ownerUid: 'preview', front: 'Derivative of sin(x)?', back: 'cos(x)', hint: 'Positive sign', intervalDays: 4, easeFactor: 2.6, repetitions: 2, lastResult: 'easy' },
];

interface Props {
  uid: string | null;
  isPreview: boolean;
  decks: FlashcardDeck[];
  materials: StudyMaterial[];
  onSaveDeck: (deck: FlashcardDeck, isCreate: boolean) => Promise<void>;
  onDeleteDeck: (id: string) => Promise<void>;
}

export function FlashcardsView({ uid, isPreview, decks, materials, onSaveDeck, onDeleteDeck }: Props) {
  const { notify } = useToast();
  const [activeDeckId, setActiveDeckId] = useState<string | null>(decks[0]?.id ?? null);
  const [cards, setCards] = useState<Flashcard[]>(isPreview ? PREVIEW_CARDS : []);
  const [cardIdx, setCardIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);

  const [genSubject, setGenSubject] = useState('Mathematics');
  const [genTopic, setGenTopic] = useState('Trigonometric Identities');
  const [genLang, setGenLang] = useState<TutorLanguage>('en');
  const [genMatId, setGenMatId] = useState('');
  const [generating, setGenerating] = useState(false);

  const [newFront, setNewFront] = useState('');
  const [newBack, setNewBack] = useState('');

  useEffect(() => {
    if (isPreview) {
      setCards(PREVIEW_CARDS);
      return;
    }
    if (!uid || !activeDeckId) {
      setCards([]);
      return;
    }
    loadDeckCards(uid, activeDeckId)
      .then((rows) => {
        setCards(rows);
        setCardIdx(0);
        setFlipped(false);
      })
      .catch(() => {});
  }, [uid, activeDeckId, isPreview]);

  const currentCard = cards[cardIdx] || null;
  const activeDeck = decks.find((d) => d.id === activeDeckId) || null;

  const handleGenerateDeck = async (e: FormEvent) => {
    e.preventDefault();
    if (isPreview || !uid) {
      notify('Sign in with Google to generate custom AI flashcard decks.', 'info');
      return;
    }
    setGenerating(true);
    try {
      const mat = materials.find((m) => m.id === genMatId);
      const res = await callAiEndpoint<{
        title: string;
        cards: Array<{ front: string; back: string; hint: string }>;
      }>('/api/ai/flashcards/generate', {
        subject: genSubject,
        topic: genTopic,
        count: 6,
        language: genLang,
        materialContext: mat ? { title: mat.title, text: mat.extractedText || mat.summary || '' } : null,
      });
      const deckId = safeId('deck');
      await onSaveDeck(
        {
          id: deckId,
          ownerUid: uid,
          title: res.title.slice(0, 160),
          subject: genSubject.slice(0, 100),
          description: `Generated from ${mat ? mat.title : genTopic}`,
          cardCount: res.cards.length,
          materialId: mat?.id || '',
        },
        true,
      );
      for (const c of res.cards) {
        await saveDeckCard(uid, deckId, safeId('card'), {
          front: c.front.slice(0, 1200),
          back: c.back.slice(0, 2400),
          hint: c.hint.slice(0, 400),
          intervalDays: 0,
          easeFactor: 2.5,
          repetitions: 0,
          lastResult: 'new',
        }, true);
      }
      setActiveDeckId(deckId);
      notify(`Created deck with ${res.cards.length} flashcards.`, 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Deck generation failed.', 'error');
    } finally {
      setGenerating(false);
    }
  };

  const handleAddCard = async (e: FormEvent) => {
    e.preventDefault();
    if (!newFront.trim() || !newBack.trim()) return;
    const cardId = safeId('card');
    const newCard: Flashcard = {
      id: cardId,
      ownerUid: uid || 'preview',
      front: newFront.trim().slice(0, 1200),
      back: newBack.trim().slice(0, 2400),
      intervalDays: 0,
      easeFactor: 2.5,
      repetitions: 0,
      lastResult: 'new',
    };
    if (!isPreview && uid && activeDeck) {
      await saveDeckCard(uid, activeDeck.id, cardId, {
        front: newCard.front,
        back: newCard.back,
        intervalDays: 0,
        easeFactor: 2.5,
        repetitions: 0,
        lastResult: 'new',
      }, true);
      await onSaveDeck({ ...activeDeck, cardCount: cards.length + 1 }, false);
    }
    setCards((prev) => [...prev, newCard]);
    setNewFront('');
    setNewBack('');
  };

  const handleRate = async (quality: ReviewQuality) => {
    if (!currentCard) return;
    const next = scheduleNextSm2Review(currentCard, quality);
    const updated = { ...currentCard, ...next };
    setCards((prev) => prev.map((c, i) => (i === cardIdx ? updated : c)));
    if (!isPreview && uid && activeDeckId) {
      await saveDeckCard(uid, activeDeckId, currentCard.id, { ...next }, false);
    }
    notify(`Next review in ${next.intervalDays} day${next.intervalDays > 1 ? 's' : ''}.`, 'success');
    setFlipped(false);
    setCardIdx((i) => (cards.length > 0 ? (i + 1) % cards.length : 0));
  };

  const handleShuffle = () => {
    setCards((prev) => [...prev].sort(() => Math.random() - 0.5));
    setCardIdx(0);
    setFlipped(false);
  };

  const handleDeleteCurrentCard = async () => {
    if (!currentCard) return;
    if (!isPreview && uid && activeDeck) {
      await deleteDeckCard(uid, activeDeck.id, currentCard.id);
      await onSaveDeck({ ...activeDeck, cardCount: Math.max(0, cards.length - 1) }, false);
    }
    setCards((prev) => prev.filter((c) => c.id !== currentCard.id));
    setCardIdx(0);
    setFlipped(false);
  };

  return (
    <div className="grid lg:grid-cols-12 gap-6">
      <div className="lg:col-span-4 space-y-4">
        <form onSubmit={handleGenerateDeck} className="bg-white dark:bg-[#131826] border border-[#E8E9F1] dark:border-[#262D42] rounded-2xl p-5 space-y-3">
          <h2 className="font-display font-bold text-base">Generate Flashcard Deck</h2>
          <input value={genSubject} onChange={(e) => setGenSubject(e.target.value)} placeholder="Subject" className="w-full rounded-lg border border-[#E8E9F1] dark:border-[#262D42] bg-[#F7F8FC] dark:bg-[#0B0E17] px-3 py-2 text-xs" />
          <input value={genTopic} onChange={(e) => setGenTopic(e.target.value)} placeholder="Topic" className="w-full rounded-lg border border-[#E8E9F1] dark:border-[#262D42] bg-[#F7F8FC] dark:bg-[#0B0E17] px-3 py-2 text-xs" />
          <div className="grid grid-cols-2 gap-2">
            <select value={genLang} onChange={(e) => setGenLang(e.target.value as TutorLanguage)} className="rounded-lg border border-[#E8E9F1] dark:border-[#262D42] bg-[#F7F8FC] dark:bg-[#0B0E17] px-2 py-1.5 text-xs">
              <option value="en">English</option>
              <option value="hi">Hindi</option>
              <option value="bilingual">Bilingual</option>
            </select>
            <select value={genMatId} onChange={(e) => setGenMatId(e.target.value)} className="rounded-lg border border-[#E8E9F1] dark:border-[#262D42] bg-[#F7F8FC] dark:bg-[#0B0E17] px-2 py-1.5 text-xs">
              <option value="">No file</option>
              {materials.filter((m) => m.status === 'analyzed').map((m) => <option key={m.id} value={m.id}>{m.title}</option>)}
            </select>
          </div>
          <button type="submit" disabled={generating} className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-lg bg-[#6257E8] text-white text-xs font-semibold">
            {generating && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            Generate Deck
          </button>
        </form>

        <div className="bg-white dark:bg-[#131826] border border-[#E8E9F1] dark:border-[#262D42] rounded-2xl p-4 space-y-2">
          <h3 className="font-display font-semibold text-sm">Decks ({decks.length})</h3>
          {decks.map((d) => (
            <div
              key={d.id}
              onClick={() => setActiveDeckId(d.id)}
              className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer text-xs ${
                activeDeckId === d.id
                  ? 'border-[#6257E8] bg-[#F0EDFF]/60 dark:bg-[#1F1D3A]'
                  : 'border-[#E8E9F1] dark:border-[#262D42]'
              }`}
            >
              <div className="min-w-0">
                <p className="font-semibold truncate">{d.title}</p>
                <p className="text-[11px] text-[#73758B]">{d.subject} · {d.cardCount} cards</p>
              </div>
              {!isPreview && (
                <button type="button" aria-label={`Delete deck ${d.title}`} onClick={(e) => { e.stopPropagation(); void onDeleteDeck(d.id); }} className="text-[#73758B] hover:text-[#E65B68]">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="lg:col-span-8 space-y-5">
        {currentCard ? (
          <div className="bg-white dark:bg-[#131826] border border-[#E8E9F1] dark:border-[#262D42] rounded-2xl p-6 space-y-5">
            <div className="flex items-center justify-between text-xs text-[#73758B] dark:text-[#9BA0B8]">
              <span className="font-mono tabular-nums">Card {cardIdx + 1} of {cards.length}</span>
              <div className="flex items-center gap-2">
                <button type="button" onClick={handleShuffle} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#E8E9F1] dark:border-[#262D42]">
                  <Shuffle className="w-3.5 h-3.5" /> Shuffle
                </button>
                <button type="button" aria-label="Delete current card" onClick={handleDeleteCurrentCard} className="p-1.5 text-[#73758B] hover:text-[#E65B68]">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="flashcard-perspective h-64 w-full">
              <button
                type="button"
                onClick={() => setFlipped((f) => !f)}
                className={`flashcard-inner relative w-full h-full text-center ${flipped ? 'is-flipped' : ''}`}
              >
                <div className="flashcard-face absolute inset-0 rounded-2xl border border-[#E8E9F1] dark:border-[#262D42] bg-[#F7F8FC] dark:bg-[#0B0E17] p-8 flex flex-col items-center justify-center gap-3">
                  <span className="text-[11px] font-medium text-[#6257E8] dark:text-[#A792FF]">Question · Click to flip</span>
                  <p className="font-display font-bold text-lg sm:text-xl leading-snug">{currentCard.front}</p>
                  {currentCard.hint && <p className="text-xs text-[#73758B] dark:text-[#9BA0B8]">Hint: {currentCard.hint}</p>}
                </div>
                <div className="flashcard-face flashcard-back absolute inset-0 rounded-2xl border border-[#6257E8]/40 bg-[#F0EDFF] dark:bg-[#1F1D3A] p-8 flex flex-col items-center justify-center gap-3">
                  <span className="text-[11px] font-medium text-[#6257E8] dark:text-[#B4A7FF]">Answer</span>
                  <p className="font-display font-semibold text-base sm:text-lg leading-relaxed">{currentCard.back}</p>
                </div>
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setFlipped((f) => !f)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#E8E9F1] dark:border-[#262D42] text-xs font-medium"
              >
                <RotateCw className="w-3.5 h-3.5" /> Flip
              </button>
              <div className="flex flex-wrap gap-2">
                {[
                  { id: 'again' as const, label: 'Needs Review', cls: 'bg-[#E65B68]/15 text-[#B8323F] dark:text-[#FCA5A5]' },
                  { id: 'hard' as const, label: 'Hard', cls: 'bg-[#F3A642]/15 text-[#9A5B0A] dark:text-[#FCD34D]' },
                  { id: 'good' as const, label: 'Good', cls: 'bg-[#6257E8]/15 text-[#4B40C4] dark:text-[#C4B5FD]' },
                  { id: 'easy' as const, label: 'Easy', cls: 'bg-[#20A66A]/15 text-[#15754A] dark:text-[#6EE7B7]' },
                ].map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => handleRate(r.id)}
                    className={`px-3.5 py-2 rounded-lg text-xs font-semibold ${r.cls}`}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-white dark:bg-[#131826] border border-[#E8E9F1] dark:border-[#262D42] rounded-2xl p-10 text-center text-xs text-[#73758B]">
            Select or generate a deck to start spaced-repetition review.
          </div>
        )}

        <form onSubmit={handleAddCard} className="bg-white dark:bg-[#131826] border border-[#E8E9F1] dark:border-[#262D42] rounded-2xl p-5 space-y-3">
          <h4 className="font-display font-semibold text-sm">Add Custom Card</h4>
          <div className="grid sm:grid-cols-2 gap-3">
            <input value={newFront} onChange={(e) => setNewFront(e.target.value)} placeholder="Front prompt / question" className="rounded-lg border border-[#E8E9F1] dark:border-[#262D42] bg-[#F7F8FC] dark:bg-[#0B0E17] px-3 py-2 text-xs" />
            <input value={newBack} onChange={(e) => setNewBack(e.target.value)} placeholder="Back answer / formula" className="rounded-lg border border-[#E8E9F1] dark:border-[#262D42] bg-[#F7F8FC] dark:bg-[#0B0E17] px-3 py-2 text-xs" />
          </div>
          <button type="submit" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#E8E9F1] dark:border-[#262D42] text-xs font-semibold hover:border-[#6257E8]/50">
            <Plus className="w-3.5 h-3.5" /> Add Card
          </button>
        </form>
      </div>
    </div>
  );
}
