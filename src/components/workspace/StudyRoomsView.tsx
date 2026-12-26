import { useEffect, useState, type FormEvent } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { Copy, Flag, Loader2, LogOut, Plus, Send, Share2, Users } from 'lucide-react';
import { db, handleFirestoreError, OperationType, safeId } from '../../lib/firebase';
import {
  createStudyRoom,
  joinStudyRoom,
  listAccessibleRooms,
  submitModerationReport,
} from '../../data/firestoreService';
import type { StudyRoom } from '../../types';
import { useToast } from '../ToastProvider';

interface Props {
  uid: string | null;
  displayName: string;
  isPreview: boolean;
}

interface RoomMessage {
  id: string;
  senderUid: string;
  senderName: string;
  content: string;
  flagged?: boolean;
}

interface RoomResource {
  id: string;
  title: string;
  content: string;
  kind: 'note' | 'quiz' | 'link';
  authorUid: string;
  authorName: string;
}

export function StudyRoomsView({ uid, displayName, isPreview }: Props) {
  const { notify } = useToast();
  const [rooms, setRooms] = useState<StudyRoom[]>([]);
  const [loading, setLoading] = useState(false);
  const [activeRoom, setActiveRoom] = useState<StudyRoom | null>(null);
  const [messages, setMessages] = useState<RoomMessage[]>([]);
  const [resources, setResources] = useState<RoomResource[]>([]);
  const [draftMsg, setDraftMsg] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('Mathematics');
  const [topic, setTopic] = useState('');
  const [description, setDescription] = useState('');
  const [isPublic, setIsPublic] = useState(true);
  const [resTitle, setResTitle] = useState('');
  const [resContent, setResContent] = useState('');
  const [resKind, setResKind] = useState<'note' | 'quiz' | 'link'>('note');
  const [activeTab, setActiveTab] = useState<'chat' | 'resources'>('chat');

  const reloadRooms = async () => {
    if (isPreview || !uid) return;
    setLoading(true);
    try {
      const list = await listAccessibleRooms(uid);
      setRooms(list);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not load study rooms.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isPreview || !uid) {
      setRooms([
        {
          id: 'preview_room_1',
          title: 'Calculus II Exam Prep Circle',
          subject: 'Mathematics',
          topic: 'Integration & Series',
          description: 'Collaborative problem-solving room (sample preview). Sign in with Google to join live rooms.',
          ownerUid: 'preview',
          ownerName: 'Aarav',
          inviteCode: 'CALC24',
          isPublic: true,
        },
      ]);
      return;
    }
    void reloadRooms();
  }, [uid, isPreview]);

  // Live onSnapshot for active room messages & resources (strictly bounded & cleaned up)
  useEffect(() => {
    if (!activeRoom || isPreview || !uid) return;
    const msgQ = query(
      collection(db, 'studyRooms', activeRoom.id, 'messages'),
      orderBy('createdAt', 'asc'),
      limit(50),
    );
    const unsubMsgs = onSnapshot(
      msgQ,
      (snap) => {
        setMessages(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as object) }) as RoomMessage),
        );
      },
      (err) => {
        console.warn('Room messages listener error:', err.message);
      },
    );

    const loadRes = async () => {
      try {
        const snap = await getDocs(
          query(collection(db, 'studyRooms', activeRoom.id, 'resources'), limit(30)),
        );
        setResources(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as object) }) as RoomResource),
        );
      } catch {
        setResources([]);
      }
    };
    void loadRes();

    return () => {
      unsubMsgs();
    };
  }, [activeRoom?.id, isPreview, uid]);

  const handleCreateRoom = async (e: FormEvent) => {
    e.preventDefault();
    if (isPreview || !uid) {
      notify('Sign in with Google to create live study rooms.', 'info');
      return;
    }
    if (!title.trim()) return;
    try {
      const { roomId, inviteCode } = await createStudyRoom({
        ownerUid: uid,
        ownerName: displayName,
        title: title.trim(),
        description: description.trim(),
        subject: subject.trim() || 'General',
        topic: topic.trim(),
        isPublic,
      });
      const created: StudyRoom = {
        id: roomId,
        title: title.trim(),
        description: description.trim(),
        subject: subject.trim() || 'General',
        topic: topic.trim(),
        ownerUid: uid,
        ownerName: displayName,
        inviteCode,
        isPublic,
      };
      setRooms((prev) => [created, ...prev]);
      setActiveRoom(created);
      setTitle('');
      setTopic('');
      setDescription('');
      setShowCreate(false);
      notify(`Study room created · Invite code ${inviteCode}`, 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not create room.', 'error');
    }
  };

  const handleOpenRoom = async (room: StudyRoom) => {
    if (isPreview || !uid) {
      setActiveRoom(room);
      setMessages([
        {
          id: 'pm1',
          senderUid: 'preview',
          senderName: 'Aarav',
          content: 'Welcome! Sign in with Google to exchange live messages, share notes, and flag content in real rooms.',
        },
      ]);
      return;
    }
    try {
      await joinStudyRoom(room.id, uid, displayName);
      setActiveRoom(room);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not join room.', 'error');
    }
  };

  const handleSendMessage = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeRoom || !draftMsg.trim()) return;
    if (isPreview || !uid) {
      notify('Sign in with Google to send real messages.', 'info');
      return;
    }
    const msgId = safeId('rmsg');
    const path = `studyRooms/${activeRoom.id}/messages/${msgId}`;
    try {
      await setDoc(doc(db, 'studyRooms', activeRoom.id, 'messages', msgId), {
        senderUid: uid,
        senderName: displayName.slice(0, 120),
        content: draftMsg.trim().slice(0, 4000),
        flagged: false,
        createdAt: serverTimestamp(),
      });
      setDraftMsg('');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  };

  const handleFlagMessage = async (msg: RoomMessage) => {
    if (!activeRoom || isPreview || !uid) return;
    try {
      await updateDoc(doc(db, 'studyRooms', activeRoom.id, 'messages', msg.id), {
        flagged: true,
      });
      await submitModerationReport({
        reporterUid: uid,
        roomId: activeRoom.id,
        messageId: msg.id,
        reason: 'Flagged by study room participant',
        excerpt: msg.content.slice(0, 400),
      });
      notify('Message flagged for admin moderation review.', 'info');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not flag message.', 'error');
    }
  };

  const handleShareResource = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeRoom || !resTitle.trim() || !resContent.trim()) return;
    if (isPreview || !uid) {
      notify('Sign in with Google to share room resources.', 'info');
      return;
    }
    const resId = safeId('rres');
    try {
      await setDoc(doc(db, 'studyRooms', activeRoom.id, 'resources', resId), {
        title: resTitle.trim().slice(0, 200),
        content: resContent.trim().slice(0, 12000),
        kind: resKind,
        authorUid: uid,
        authorName: displayName.slice(0, 120),
        createdAt: serverTimestamp(),
      });
      setResources((prev) => [
        {
          id: resId,
          title: resTitle.trim(),
          content: resContent.trim(),
          kind: resKind,
          authorUid: uid,
          authorName: displayName,
        },
        ...prev,
      ]);
      setResTitle('');
      setResContent('');
      notify('Shared resource added to room.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not share resource.', 'error');
    }
  };

  const handleLeaveRoom = async () => {
    if (!activeRoom) return;
    if (!isPreview && uid && activeRoom.ownerUid !== uid) {
      try {
        await deleteDoc(doc(db, 'studyRooms', activeRoom.id, 'members', uid));
      } catch {
        // ignore if already removed
      }
    }
    setActiveRoom(null);
    setMessages([]);
    setResources([]);
  };

  const copyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      notify(`Invite code ${code} copied.`, 'success');
    } catch {
      notify(`Invite code: ${code}`, 'info');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-[#17172A] dark:text-[#F1F3FA]">
            Collaborative Study Rooms
          </h2>
          <p className="text-sm text-[#73758B] dark:text-[#9BA0B8] mt-0.5">
            Discuss concepts in real time, share notes and group prompts, and report inappropriate messages.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreate((s) => !s)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#6257E8] hover:bg-[#5246D8] text-white text-xs font-semibold self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Create Room
        </button>
      </div>

      {showCreate && (
        <form
          onSubmit={handleCreateRoom}
          className="bg-white dark:bg-[#131826] border border-[#E8E9F1] dark:border-[#262D42] rounded-2xl p-5 space-y-4"
        >
          <div className="grid sm:grid-cols-3 gap-3">
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Room title"
              className="rounded-lg border border-[#E8E9F1] dark:border-[#262D42] bg-[#F7F8FC] dark:bg-[#0B0E17] px-3.5 py-2 text-sm"
            />
            <input
              type="text"
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Subject"
              className="rounded-lg border border-[#E8E9F1] dark:border-[#262D42] bg-[#F7F8FC] dark:bg-[#0B0E17] px-3.5 py-2 text-sm"
            />
            <input
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="Focus topic (optional)"
              className="rounded-lg border border-[#E8E9F1] dark:border-[#262D42] bg-[#F7F8FC] dark:bg-[#0B0E17] px-3.5 py-2 text-sm"
            />
          </div>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Brief room description and study goals..."
            className="w-full rounded-lg border border-[#E8E9F1] dark:border-[#262D42] bg-[#F7F8FC] dark:bg-[#0B0E17] px-3.5 py-2 text-sm"
          />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-[#55586E] dark:text-[#C5CBE0]">
              <input
                type="checkbox"
                checked={isPublic}
                onChange={(e) => setIsPublic(e.target.checked)}
                className="rounded border-[#E8E9F1]"
              />
              Publicly discoverable to signed-in learners
            </label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="px-4 py-2 rounded-lg border border-[#E8E9F1] dark:border-[#262D42] text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#6257E8] hover:bg-[#5246D8] text-white text-xs font-semibold"
              >
                Create Study Room
              </button>
            </div>
          </div>
        </form>
      )}

      <div className="grid lg:grid-cols-12 gap-6">
        <aside className="lg:col-span-4 space-y-3">
          {loading ? (
            <div className="bg-white dark:bg-[#131826] border border-[#E8E9F1] dark:border-[#262D42] rounded-2xl p-6 flex items-center justify-center gap-2 text-xs text-[#73758B]">
              <Loader2 className="w-4 h-4 animate-spin" />
              Loading rooms...
            </div>
          ) : rooms.length === 0 ? (
            <div className="bg-white dark:bg-[#131826] border border-[#E8E9F1] dark:border-[#262D42] rounded-2xl p-6 text-center space-y-2">
              <Users className="w-7 h-7 mx-auto text-[#6257E8] dark:text-[#A792FF]" />
              <p className="text-sm font-semibold">No study rooms yet</p>
              <p className="text-xs text-[#73758B] dark:text-[#9BA0B8]">Create the first room to study with peers.</p>
            </div>
          ) : (
            rooms.map((r) => (
              <div
                key={r.id}
                className={`p-4 rounded-2xl border transition-colors ${
                  activeRoom?.id === r.id
                    ? 'bg-[#F0EDFF] dark:bg-[#1F1D3A] border-[#6257E8]/40'
                    : 'bg-white dark:bg-[#131826] border-[#E8E9F1] dark:border-[#262D42]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[11px] font-medium text-[#6257E8] dark:text-[#B4A7FF]">{r.subject}</p>
                    <h3 className="font-display font-semibold text-sm truncate mt-0.5">{r.title}</h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => void copyCode(r.inviteCode)}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-[#E8E9F1] dark:border-[#262D42] bg-[#F7F8FC] dark:bg-[#0B0E17] font-mono text-[10px] hover:border-[#6257E8]/40"
                  >
                    <Copy className="w-3 h-3" />
                    {r.inviteCode}
                  </button>
                </div>
                {r.description && (
                  <p className="text-xs text-[#73758B] dark:text-[#9BA0B8] mt-1.5 line-clamp-2">{r.description}</p>
                )}
                <button
                  type="button"
                  onClick={() => void handleOpenRoom(r)}
                  className="mt-3 w-full py-2 rounded-lg bg-[#6257E8] hover:bg-[#5246D8] text-white text-xs font-semibold"
                >
                  {activeRoom?.id === r.id ? 'Active Room' : 'Join & Open'}
                </button>
              </div>
            ))
          )}
        </aside>

        <section className="lg:col-span-8">
          {!activeRoom ? (
            <div className="bg-white dark:bg-[#131826] border border-[#E8E9F1] dark:border-[#262D42] rounded-2xl p-12 text-center space-y-2">
              <Users className="w-8 h-8 mx-auto text-[#6257E8] dark:text-[#A792FF]" />
              <p className="font-display font-semibold text-base">Select a study room</p>
              <p className="text-sm text-[#73758B] dark:text-[#9BA0B8]">
                Choose a room from the list to open live discussion messages and shared study resources.
              </p>
            </div>
          ) : (
            <div className="bg-white dark:bg-[#131826] border border-[#E8E9F1] dark:border-[#262D42] rounded-2xl overflow-hidden flex flex-col min-h-[480px]">
              <div className="p-4 sm:p-5 border-b border-[#E8E9F1] dark:border-[#262D42] flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-display font-bold text-base">{activeRoom.title}</h3>
                  <p className="text-xs text-[#73758B] dark:text-[#9BA0B8]">
                    {activeRoom.subject} {activeRoom.topic ? `· ${activeRoom.topic}` : ''} · Code{' '}
                    <span className="font-mono font-semibold text-[#6257E8] dark:text-[#B4A7FF]">{activeRoom.inviteCode}</span>
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <div className="flex rounded-lg border border-[#E8E9F1] dark:border-[#262D42] overflow-hidden text-xs">
                    <button
                      type="button"
                      onClick={() => setActiveTab('chat')}
                      className={`px-3 py-1.5 font-medium ${activeTab === 'chat' ? 'bg-[#6257E8] text-white' : 'text-[#73758B]'}`}
                    >
                      Discussion
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('resources')}
                      className={`px-3 py-1.5 font-medium ${activeTab === 'resources' ? 'bg-[#6257E8] text-white' : 'text-[#73758B]'}`}
                    >
                      Resources ({resources.length})
                    </button>
                  </div>
                  <button
                    type="button"
                    aria-label="Leave room"
                    onClick={() => void handleLeaveRoom()}
                    className="p-2 rounded-lg text-[#73758B] hover:text-[#E65B68] hover:bg-[#E65B68]/10"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {activeTab === 'chat' ? (
                <>
                  <div className="flex-1 p-4 sm:p-5 space-y-3 overflow-y-auto max-h-[360px]">
                    {messages.length === 0 ? (
                      <p className="text-xs text-[#73758B] text-center py-8">No messages yet. Start the study conversation!</p>
                    ) : (
                      messages.map((m) => (
                        <div key={m.id} className="rounded-xl bg-[#F7F8FC] dark:bg-[#0B0E17] border border-[#E8E9F1] dark:border-[#262D42] p-3">
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <span className="text-xs font-semibold text-[#17172A] dark:text-[#F1F3FA]">{m.senderName}</span>
                            {!isPreview && (
                              <button
                                type="button"
                                aria-label="Flag message for moderation"
                                onClick={() => void handleFlagMessage(m)}
                                className={`text-[11px] inline-flex items-center gap-1 ${m.flagged ? 'text-[#E65B68]' : 'text-[#73758B] hover:text-[#E65B68]'}`}
                              >
                                <Flag className="w-3 h-3" />
                                {m.flagged ? 'Flagged' : 'Report'}
                              </button>
                            )}
                          </div>
                          <p className="text-sm text-[#55586E] dark:text-[#D1D6EA] whitespace-pre-wrap">{m.content}</p>
                        </div>
                      ))
                    )}
                  </div>
                  <form onSubmit={handleSendMessage} className="p-4 border-t border-[#E8E9F1] dark:border-[#262D42] flex gap-2">
                    <input
                      type="text"
                      value={draftMsg}
                      onChange={(e) => setDraftMsg(e.target.value)}
                      placeholder="Share a question, hint, or formula..."
                      className="flex-1 rounded-lg border border-[#E8E9F1] dark:border-[#262D42] bg-[#F7F8FC] dark:bg-[#0B0E17] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#6257E8]/40"
                    />
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#6257E8] hover:bg-[#5246D8] text-white text-xs font-semibold"
                    >
                      <Send className="w-4 h-4" />
                      Send
                    </button>
                  </form>
                </>
              ) : (
                <div className="p-4 sm:p-5 space-y-5 flex-1">
                  <form onSubmit={handleShareResource} className="rounded-xl bg-[#F7F8FC] dark:bg-[#0B0E17] border border-[#E8E9F1] dark:border-[#262D42] p-4 space-y-3">
                    <div className="grid sm:grid-cols-3 gap-2.5">
                      <input
                        type="text"
                        required
                        value={resTitle}
                        onChange={(e) => setResTitle(e.target.value)}
                        placeholder="Resource title"
                        className="sm:col-span-2 rounded-lg border border-[#E8E9F1] dark:border-[#262D42] bg-white dark:bg-[#131826] px-3 py-2 text-xs"
                      />
                      <select
                        value={resKind}
                        onChange={(e) => setResKind(e.target.value as 'note' | 'quiz' | 'link')}
                        className="rounded-lg border border-[#E8E9F1] dark:border-[#262D42] bg-white dark:bg-[#131826] px-3 py-2 text-xs"
                      >
                        <option value="note">Shared Note</option>
                        <option value="quiz">Group Quiz Prompt</option>
                        <option value="link">Reference Link</option>
                      </select>
                    </div>
                    <textarea
                      rows={2}
                      required
                      value={resContent}
                      onChange={(e) => setResContent(e.target.value)}
                      placeholder="Paste notes, practice prompt, or https:// study link..."
                      className="w-full rounded-lg border border-[#E8E9F1] dark:border-[#262D42] bg-white dark:bg-[#131826] px-3 py-2 text-xs"
                    />
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#6257E8] hover:bg-[#5246D8] text-white text-xs font-semibold"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                      Share to Room
                    </button>
                  </form>

                  <div className="space-y-2.5">
                    {resources.length === 0 ? (
                      <p className="text-xs text-[#73758B] text-center py-6">No shared resources yet.</p>
                    ) : (
                      resources.map((res) => (
                        <div key={res.id} className="rounded-xl border border-[#E8E9F1] dark:border-[#262D42] p-3.5 space-y-1">
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-semibold text-[#17172A] dark:text-[#F1F3FA]">{res.title}</span>
                            <span className="capitalize text-[11px] text-[#6257E8] dark:text-[#B4A7FF]">{res.kind}</span>
                          </div>
                          <p className="text-xs text-[#55586E] dark:text-[#C5CBE0] whitespace-pre-wrap">{res.content}</p>
                          <p className="text-[11px] text-[#73758B]">Shared by {res.authorName}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
