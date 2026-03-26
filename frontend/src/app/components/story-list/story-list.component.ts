import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiService, Story } from '../../services/api.service';

type StoryTab = 'top' | 'new' | 'best';

@Component({
    selector: 'app-story-list',
    standalone: true,
    imports: [CommonModule, RouterLink],
    templateUrl: './story-list.component.html',
    styleUrl: './story-list.component.scss',
})
export class StoryListComponent implements OnInit {
    tabs: StoryTab[] = ['top', 'new', 'best'];
    activeTab: StoryTab = 'top';

    stories: Story[] = [];
    page = 1;
    hasMore = true;
    loading = false;
    error = '';

    constructor(private readonly api: ApiService) { }

    ngOnInit(): void {
        this.loadStories(true);
    }

    switchTab(tab: StoryTab): void {
        if (tab === this.activeTab) return;
        this.activeTab = tab;
        this.loadStories(true);
    }

    loadMore(): void {
        if (this.loading || !this.hasMore) return;
        this.page += 1;
        this.loadStories(false);
    }

    loadStories(reset: boolean): void {
        if (reset) {
            this.page = 1;
            this.stories = [];
            this.hasMore = true;
        }

        this.loading = true;
        this.error = '';

        this.api.getStories(this.activeTab, this.page).subscribe({
            next: (res) => {
                this.stories = reset ? res.stories : [...this.stories, ...res.stories];
                this.hasMore = res.hasMore;
                this.loading = false;
            },
            error: (err) => {
                this.loading = false;
                this.error = err?.error?.message || 'Could not load stories.';
            },
        });
    }

    domain(url?: string): string {
        if (!url) return 'news.ycombinator.com';
        try {
            return new URL(url).hostname.replace(/^www\./, '');
        } catch {
            return 'link';
        }
    }

    timeAgo(unixSeconds?: number): string {
        if (!unixSeconds) return 'unknown time';
        const diff = Math.max(0, Math.floor(Date.now() / 1000) - unixSeconds);
        const units = [
            { label: 'y', value: 31536000 },
            { label: 'mo', value: 2592000 },
            { label: 'd', value: 86400 },
            { label: 'h', value: 3600 },
            { label: 'm', value: 60 },
        ];

        for (const unit of units) {
            const amount = Math.floor(diff / unit.value);
            if (amount >= 1) {
                return `${amount}${unit.label} ago`;
            }
        }

        return 'just now';
    }
}
