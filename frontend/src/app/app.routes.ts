import { Routes } from '@angular/router';

export const appRoutes: Routes = [
    {
        path: '',
        pathMatch: 'full',
        redirectTo: 'stories',
    },
    {
        path: 'stories',
        loadComponent: () =>
            import('./components/story-list/story-list.component').then((m) => m.StoryListComponent),
    },
    {
        path: 'stories/:id',
        loadComponent: () =>
            import('./components/story-detail/story-detail.component').then((m) => m.StoryDetailComponent),
    },
    {
        path: 'bookmarks',
        loadComponent: () =>
            import('./components/bookmarks/bookmarks.component').then((m) => m.BookmarksComponent),
    },
    {
        path: '**',
        redirectTo: 'stories',
    },
];
