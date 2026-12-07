import { useQuery } from '@tanstack/react-query';
import type { Category } from '../data/models';
import { api } from './api';

export function useCategories() {
  return useQuery({
    queryKey: ['categories'],
    queryFn: () => api<Category[]>('/categories'),
  });
}
