import { CommonModule } from '@angular/common';
import { Component, Input, forwardRef } from '@angular/core';
import { Comment } from '../../services/api.service';

@Component({
    selector: 'app-comment',
    standalone: true,
    imports: [CommonModule, forwardRef(() => CommentComponent)],
    templateUrl: './comment.component.html',
    styleUrl: './comment.component.scss',
})
export class CommentComponent {
    @Input({ required: true }) comment!: Comment;
    @Input() depth = 0;

    collapsed = false;
}
