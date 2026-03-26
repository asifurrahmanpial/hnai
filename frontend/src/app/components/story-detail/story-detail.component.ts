import { CommonModule, Location } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { ApiService, StoryDetail, Summary } from '../../services/api.service';
import { CommentComponent } from '../comment/comment.component';

@Component({
    selector: 'app-story-detail',
    standalone: true,
    imports: [CommonModule, CommentComponent],
    templateUrl: './story-detail.component.html',
    styleUrl: './story-detail.component.scss',
})
export class StoryDetailComponent implements OnInit {
    storyId = 0;
    story: StoryDetail | null = null;

    loading = false;
    error = '';

    isBookmarked = false;
    bookmarkBusy = false;

    summary: Summary | null = null;
    summarizing = false;
    summaryError = '';

    constructor(
        private readonly route: ActivatedRoute,
        private readonly api: ApiService,
        private readonly router: Router,
        private readonly location: Location
    ) { }

    ngOnInit(): void {
        this.storyId = Number(this.route.snapshot.paramMap.get('id'));
        if (!Number.isFinite(this.storyId)) {
            this.error = 'Invalid story id.';
            return;
        }

        this.loadStoryData();
    }

    loadStoryData(): void {
        this.loading = true;
        this.error = '';

        forkJoin({
            story: this.api.getStory(this.storyId),
            bookmark: this.api.checkBookmark(this.storyId).pipe(
                catchError(() => of({ exists: false, bookmark: null }))
            ),
        }).subscribe({
            next: ({ story, bookmark }) => {
                this.story = story;
                this.isBookmarked = bookmark.exists;
                this.loading = false;
            },
            error: (err) => {
                this.loading = false;
                this.error = err?.error?.message || 'Could not load story details.';
            },
        });
    }

    toggleBookmark(): void {
        if (!this.story || this.bookmarkBusy) return;

        this.bookmarkBusy = true;

        if (this.isBookmarked) {
            this.api.removeBookmark(this.story.id).subscribe({
                next: () => {
                    this.isBookmarked = false;
                    this.bookmarkBusy = false;
                },
                error: () => {
                    this.bookmarkBusy = false;
                },
            });
            return;
        }

        this.api
            .addBookmark({
                hnId: this.story.id,
                title: this.story.title,
                url: this.story.url,
                points: this.story.points || 0,
                author: this.story.author || 'unknown',
                time: this.story.created_at_i || 0,
                commentCount: this.story.children?.length || 0,
            })
            .subscribe({
                next: () => {
                    this.isBookmarked = true;
                    this.bookmarkBusy = false;
                },
                error: () => {
                    this.bookmarkBusy = false;
                },
            });
    }

    summarizeDiscussion(): void {
        if (this.summarizing || !this.story) return;

        this.summarizing = true;
        this.summaryError = '';

        this.api.getSummary(this.story.id).subscribe({
            next: (res) => {
                this.summary = res;
                this.summarizing = false;
            },
            error: (err) => {
                this.summarizing = false;
                this.summaryError = err?.error?.message || 'Could not summarize discussion.';
            },
        });
    }

    sentimentEmoji(sentiment?: string): string {
        if (sentiment === 'positive') return '😀';
        if (sentiment === 'negative') return '😟';
        if (sentiment === 'mixed') return '🧩';
        return '😐';
    }

    goBack(): void {
        if (window.history.length > 1) {
            this.location.back();
            return;
        }

        void this.router.navigate(['/stories']);
    }
}
