import {
  appDateKey,
  categoryMatchesLabel,
  COMMENT_BULK_MAX_SIZE,
  type CommentCategory,
  type CommentDto,
  type CommentSortOrder,
  type DecisionSource,
  type ModerationLabel, DEFAULT_COMMENT_PAGE_SIZE, DEFAULT_COMMENT_SORT_ORDER } from "@acms/shared";
import { create } from "zustand";

export interface CommentDraftRow {
  key: string;
  nickname: string;
  content: string;
}

interface CommentsUiState {
  draftRows: CommentDraftRow[];
  isCreateOpen: boolean;
  page: number;
  pageSize: number;
  search: string;
  order: CommentSortOrder;
  decidedBy: DecisionSource | null;
  label: ModerationLabel | null;
  category: CommentCategory | null;
  dateFrom: string | null;
  dateTo: string | null;
  detailComment: CommentDto | null;
  reviewComment: CommentDto | null;
  addDraftRow: () => void;
  updateDraftRow: (key: string, patch: Partial<Omit<CommentDraftRow, "key">>) => void;
  removeDraftRow: (key: string) => void;
  clearDraft: () => void;
  openCreate: () => void;
  closeCreate: () => void;
  setPagination: (page: number, pageSize: number) => void;
  setSearch: (search: string) => void;
  setOrder: (order: CommentSortOrder) => void;
  setDecidedBy: (decidedBy: DecisionSource | null) => void;
  setLabel: (label: ModerationLabel | null) => void;
  setCategory: (category: CommentCategory | null) => void;
  setDateRange: (dateFrom: string | null, dateTo: string | null) => void;
  showFirstPage: () => void;
  openDetail: (comment: CommentDto) => void;
  closeDetail: () => void;
  openReview: (comment: CommentDto) => void;
  closeReview: () => void;
}

const today = appDateKey(new Date());

let draftRowSequence = 0;

function emptyDraftRow(): CommentDraftRow {
  draftRowSequence += 1;
  return { key: `draft-${draftRowSequence}`, nickname: "", content: "" };
}

export const useCommentsUiStore = create<CommentsUiState>()((set) => ({
  draftRows: [emptyDraftRow()],
  isCreateOpen: false,
  page: 1,
  pageSize: DEFAULT_COMMENT_PAGE_SIZE,
  search: "",
  order: DEFAULT_COMMENT_SORT_ORDER,
  decidedBy: null,
  label: null,
  category: null,
  dateFrom: today,
  dateTo: today,
  detailComment: null,
  reviewComment: null,
  addDraftRow: () =>
    set((state) =>
      state.draftRows.length >= COMMENT_BULK_MAX_SIZE ? {} : { draftRows: [...state.draftRows, emptyDraftRow()] },
    ),
  updateDraftRow: (key, patch) =>
    set((state) => ({ draftRows: state.draftRows.map((row) => (row.key === key ? { ...row, ...patch } : row)) })),
  removeDraftRow: (key) =>
    set((state) => {
      const draftRows = state.draftRows.filter((row) => row.key !== key);
      return { draftRows: draftRows.length > 0 ? draftRows : [emptyDraftRow()] };
    }),
  clearDraft: () => set({ draftRows: [emptyDraftRow()] }),
  openCreate: () => set({ isCreateOpen: true }),
  closeCreate: () => set({ isCreateOpen: false }),
  setPagination: (page, pageSize) =>
    set((state) => ({ page: pageSize === state.pageSize ? page : 1, pageSize })),
  setSearch: (search) => set((state) => (state.search === search ? {} : { search, page: 1 })),
  setOrder: (order) => set((state) => (state.order === order ? {} : { order, page: 1 })),
  setDecidedBy: (decidedBy) => set((state) => (state.decidedBy === decidedBy ? {} : { decidedBy, page: 1 })),
  setLabel: (label) =>
    set((state) => {
      if (state.label === label) return {};
      const keepsCategory = label === null || state.category === null || categoryMatchesLabel(state.category, label);
      return { label, category: keepsCategory ? state.category : null, page: 1 };
    }),
  setCategory: (category) => set((state) => (state.category === category ? {} : { category, page: 1 })),
  setDateRange: (dateFrom, dateTo) =>
    set((state) => (state.dateFrom === dateFrom && state.dateTo === dateTo ? {} : { dateFrom, dateTo, page: 1 })),
  showFirstPage: () => set({ page: 1 }),
  openDetail: (detailComment) => set({ detailComment }),
  closeDetail: () => set({ detailComment: null }),
  openReview: (reviewComment) => set({ reviewComment }),
  closeReview: () => set({ reviewComment: null }),
}));
