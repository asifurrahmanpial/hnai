import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { ApiService, Bookmark } from '../../services/api.service';

@Component({
    selector: 'app-bookmarks',
    standalone: true,
    imports: [CommonModule, FormsModule, RouterLink],
    templateUrl: './bookmarks.component.html',
    styleUrl: './bookmarks.component.scss',
})
export class BookmarksComponent implements OnInit, OnDestroy {
    bookmarks: Bookmark[] = [];
    loading = false;
    error = '';
    searchTerm = '';

    private readonly search$ = new Subject<string>();
    private readonly destroy$ = new Subject<void>();

    constructor(private readonly api: ApiService) { }

    ngOnInit(): void {
        this.fetchBookmarks();

        this.search$
            .pipe(debounceTime(300), distinctUntilChanged(), takeUntil(this.destroy$))
            .subscribe((term) => this.fetchBookmarks(term));
    }

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
    }

    onSearchChange(term: string): void {
        this.search$.next(term);
    }

    fetchBookmarks(search?: string): void {
        this.loading = true;
        this.error = '';

        this.api.getBookmarks(search).subscribe({
            next: (res) => {
                this.bookmarks = res;
                this.loading = false;
            },
            error: (err) => {
                this.loading = false;
                this.error = err?.error?.message || 'Could not load bookmarks.';
            },
        });
    }

    removeBookmark(hnId: number): void {
        const previous = [...this.bookmarks];
        this.bookmarks = this.bookmarks.filter((b) => b.hnId !== hnId);

        this.api.removeBookmark(hnId).subscribe({
            error: () => {
                this.bookmarks = previous;
            },
        });
    }
}
