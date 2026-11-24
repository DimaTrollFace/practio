import { useDispatch, useSelector } from 'react-redux';
// Type-only: erased at build time, so shared/ never loads app/ at runtime.
import type { AppDispatch, RootState } from '@/app/store';

export const useAppDispatch = useDispatch.withTypes<AppDispatch>();
export const useAppSelector = useSelector.withTypes<RootState>();
