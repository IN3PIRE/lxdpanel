import { useEffect, useState, useCallback } from 'react';
import { PlusIcon, MagnifyingGlassIcon, FunnelIcon } from '@heroicons/react/24/outline';
import { ServerStackIcon } from '@heroicons/react/24/outline';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Spinner from '@/components/ui/Spinner';
import Pagination from '@/components/ui/Pagination';
import EmptyState from '@/components/ui/EmptyState';
import ContainerCard from '@/components/containers/ContainerCard';
import CreateContainerModal from '@/components/containers/CreateContainerModal';
import { useContainers } from '@/hooks/useContainers';
import type { ContainerStatus } from '@/types';

const statusFilters: (ContainerStatus | 'ALL')[] = [
  'ALL',
  'RUNNING',
  'STOPPED',
  'CREATING',
  'ERROR',
];

export default function ContainersPage() {
  const {
    containers,
    isLoading,
    pagination,
    fetchContainers,
  } = useContainers();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<ContainerStatus | 'ALL'>('ALL');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  useEffect(() => {
    fetchContainers(1, pagination.limit);
  }, [fetchContainers, pagination.limit]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const filteredContainers = containers.filter((c) => {
    const matchesSearch =
      c.name.toLowerCase().includes(debouncedSearch.toLowerCase()) ||
      c.image.toLowerCase().includes(debouncedSearch.toLowerCase());
    const matchesStatus = statusFilter === 'ALL' || c.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handlePageChange = useCallback(
    (page: number) => {
      fetchContainers(page, pagination.limit);
    },
    [fetchContainers, pagination.limit]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-surface-900 dark:text-surface-100">
            Containers
          </h1>
          <p className="text-surface-500 dark:text-surface-400 mt-1">
            Manage your virtual desktop containers
          </p>
        </div>
        <Button
          leftIcon={<PlusIcon className="w-4 h-4" />}
          onClick={() => setShowCreateModal(true)}
        >
          Create Container
        </Button>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-400" />
          <input
            type="text"
            placeholder="Search containers by name or image..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-surface-300 dark:border-surface-600 bg-white dark:bg-surface-800 text-sm text-surface-900 dark:text-surface-100 placeholder-surface-400 focus:outline-none focus:ring-2 focus:ring-primary-500/50 focus:border-primary-500"
          />
        </div>
        <div className="flex gap-1.5 overflow-x-auto">
          {statusFilters.map((filter) => (
            <button
              key={filter}
              onClick={() => setStatusFilter(filter)}
              className={`px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                statusFilter === filter
                  ? 'bg-primary-600 text-white dark:bg-primary-500'
                  : 'bg-surface-100 dark:bg-surface-800 text-surface-600 dark:text-surface-400 hover:bg-surface-200 dark:hover:bg-surface-700'
              }`}
            >
              {filter === 'ALL' ? 'All' : filter}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <Spinner size="lg" />
        </div>
      ) : filteredContainers.length === 0 ? (
        <EmptyState
          icon={<ServerStackIcon className="w-16 h-16" />}
          title={containers.length === 0 ? 'No containers yet' : 'No containers match your search'}
          description={
            containers.length === 0
              ? 'Create your first container to get started with virtual desktops.'
              : 'Try adjusting your search or filter criteria.'
          }
          action={
            containers.length === 0 ? (
              <Button
                leftIcon={<PlusIcon className="w-4 h-4" />}
                onClick={() => setShowCreateModal(true)}
              >
                Create Container
              </Button>
            ) : undefined
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredContainers.map((container) => (
              <ContainerCard key={container.id} container={container} />
            ))}
          </div>

          <Pagination
            currentPage={pagination.page}
            totalPages={pagination.totalPages}
            onPageChange={handlePageChange}
          />
        </>
      )}

      <CreateContainerModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
      />
    </div>
  );
}
