// A standard, region-based Quadtree implementation for efficient 2D collision detection.
// This data structure recursively subdivides the game space into quadrants, allowing for
// rapid querying of objects within a specific area, dramatically reducing the number of
// collision checks needed per frame.

export class Rectangle {
    x: number;
    y: number;
    width: number;
    height: number;
    
    constructor(x: number, y: number, width: number, height: number) {
        this.x = x;
        this.y = y;
        this.width = width;
        this.height = height;
    }
    
    intersects(other: Rectangle): boolean {
        // Returns true if this rectangle intersects with another one.
        return !(
            other.x > this.x + this.width ||
            other.x + other.width < this.x ||
            other.y > this.y + this.height ||
            other.y + other.height < this.y
        );
    }
}

export interface QuadtreeObject<T> {
    bounds: Rectangle;
    data: T;
}

export class Quadtree<T> {
    private maxObjects: number;
    private maxLevels: number;
    private level: number;
    private objects: QuadtreeObject<T>[];
    private nodes: Quadtree<T>[];
    private bounds: Rectangle;

    /**
     * @param bounds The Rectangle object representing the boundary of this quadtree node.
     * @param maxObjects The maximum number of objects a node can hold before it splits.
     * @param maxLevels The deepest level that the quadtree can be.
     * @param level (optional) The current level of the node. Default: 0.
     */
    constructor(bounds: Rectangle, maxObjects: number, maxLevels: number, level = 0) {
        this.bounds = bounds;