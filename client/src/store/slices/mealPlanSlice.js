import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { mealPlanService } from '../../services/mealPlanService';
import { extractErrorMessage, getMondayISO } from '../../utils/formatters';
import { aggregateShoppingList } from '../../utils/shoppingList';

export const fetchMealPlan = createAsyncThunk(
  'mealPlan/fetchWeek',
  async (weekStart, { rejectWithValue }) => {
    try {
      const res = await mealPlanService.getWeek(weekStart);
      return res.data;
    } catch (err) {
      return rejectWithValue(extractErrorMessage(err));
    }
  }
);

export const updateMealSlot = createAsyncThunk(
  'mealPlan/updateSlot',
  async (payload, { rejectWithValue }) => {
    try {
      const res = await mealPlanService.setSlot(payload);
      return res.data;
    } catch (err) {
      return rejectWithValue(extractErrorMessage(err));
    }
  }
);

export const fetchShoppingList = createAsyncThunk(
  'mealPlan/fetchShoppingList',
  async (weekStart, { rejectWithValue }) => {
    try {
      const res = await mealPlanService.getShoppingList(weekStart);
      return res.data;
    } catch (err) {
      return rejectWithValue(extractErrorMessage(err));
    }
  }
);

export const clearWeekPlan = createAsyncThunk(
  'mealPlan/clearWeek',
  async (weekStart, { rejectWithValue }) => {
    try {
      const res = await mealPlanService.clearWeek(weekStart);
      return res.data;
    } catch (err) {
      return rejectWithValue(extractErrorMessage(err));
    }
  }
);

const initialState = {
  weekStart: getMondayISO(),
  slots: [],
  shoppingList: [],
  loading: false,
  shoppingLoading: false,
  error: '',
};

const mealPlanSlice = createSlice({
  name: 'mealPlan',
  initialState,
  reducers: {
    setWeekStart: (state, action) => ({
      ...state,
      weekStart: action.payload,
    }),
    generateShoppingList: (state) => ({
      ...state,
      shoppingList: aggregateShoppingList(state.slots),
    }),
    resetMealPlan: () => initialState,
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchMealPlan.pending, (state) => ({
        ...state,
        loading: true,
        error: '',
      }))
      .addCase(fetchMealPlan.fulfilled, (state, action) => {
        const nextSlots = action.payload.slots || [];
        return {
          ...state,
          loading: false,
          weekStart: action.payload.weekStart,
          slots: nextSlots,
          shoppingList: aggregateShoppingList(nextSlots),
        };
      })
      .addCase(fetchMealPlan.rejected, (state, action) => ({
        ...state,
        loading: false,
        error: action.payload || 'Không tải được thực đơn tuần',
      }))
      .addCase(updateMealSlot.fulfilled, (state, action) => {
        const nextSlots = action.payload.slots || [];
        return {
          ...state,
          weekStart: action.payload.weekStart,
          slots: nextSlots,
          shoppingList: aggregateShoppingList(nextSlots),
        };
      })
      .addCase(clearWeekPlan.fulfilled, (state, action) => ({
        ...state,
        weekStart: action.payload.weekStart,
        slots: [],
        shoppingList: [],
      }))
      .addCase(fetchShoppingList.pending, (state) => ({
        ...state,
        shoppingLoading: true,
      }))
      .addCase(fetchShoppingList.fulfilled, (state, action) => ({
        ...state,
        shoppingLoading: false,
        shoppingList: action.payload.items || [],
      }))
      .addCase(fetchShoppingList.rejected, (state, action) => ({
        ...state,
        shoppingLoading: false,
        error: action.payload || 'Không sinh được danh sách đi chợ',
      }));
  },
});

export const { setWeekStart, generateShoppingList, resetMealPlan } = mealPlanSlice.actions;
export default mealPlanSlice.reducer;