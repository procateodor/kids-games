import { useQuery } from '@tanstack/react-query';
import { fetchBootstrap } from './client';

/** `GET /api/v1/bootstrap`, cached for 5 minutes (doc 16 §1.4). Adult screens only: play never calls the API. */
export const useBootstrap = () => useQuery({ queryKey: ['system', 'bootstrap'], queryFn: fetchBootstrap, staleTime: 5 * 60_000 });
