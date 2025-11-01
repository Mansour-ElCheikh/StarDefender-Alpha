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
        this.maxObjects = maxObjects;
        this.maxLevels = maxLevels;
        this.level = level;
        this.objects = [];
        this.nodes = [];
    }

    /**
     * Clears the quadtree and all its child nodes.
     */
    clear(): void {
        this.objects = [];
        for (const node of this.nodes) {
            node.clear();
        }
        this.nodes = [];
    }

    /**
     * Splits the node into 4 subnodes.
     */
    private split(): void {
        const subWidth = this.bounds.width / 2;
        const subHeight = this.bounds.height / 2;
        const x = this.bounds.x;
        const y = this.bounds.y;

        // Top-right node
        this.nodes[0] = new Quadtree(
            new Rectangle(x + subWidth, y, subWidth, subHeight),
            this.maxObjects,
            this.maxLevels,
            this.level + 1
        );

        // Top-left node
        this.nodes[1] = new Quadtree(
            new Rectangle(x, y, subWidth, subHeight),
            this.maxObjects,
            this.maxLevels,
            this.level + 1
        );

        // Bottom-left node
        this.nodes[2] = new Quadtree(
            new Rectangle(x, y + subHeight, subWidth, subHeight),
            this.maxObjects,
            this.maxLevels,
            this.level + 1
        );

        // Bottom-right node
        this.nodes[3] = new Quadtree(
            new Rectangle(x + subWidth, y + subHeight, subWidth, subHeight),
            this.maxObjects,
            this.maxLevels,
            this.level + 1
        );
    }

    /**
     * Determine which node the object belongs to. -1 means the object cannot completely fit within a child node
     * and is part of the parent node.
     */
    private getIndex(rect: Rectangle): number {
        let index = -1;
        const verticalMidpoint = this.bounds.x + this.bounds.width / 2;
        const horizontalMidpoint = this.bounds.y + this.bounds.height / 2;

        // Object can completely fit within the top quadrants
        const topQuadrant = rect.y < horizontalMidpoint && rect.y + rect.height < horizontalMidpoint;
        // Object can completely fit within the bottom quadrants
        const bottomQuadrant = rect.y > horizontalMidpoint;

        // Object can completely fit within the left quadrants
        if (rect.x < verticalMidpoint && rect.x + rect.width < verticalMidpoint) {
            if (topQuadrant) {
                index = 1;
            } else if (bottomQuadrant) {
                index = 2;
            }
        }
        // Object can completely fit within the right quadrants
        else if (rect.x > verticalMidpoint) {
            if (topQuadrant) {
                index = 0;
            } else if (bottomQuadrant) {
                index = 3;
            }
        }

        return index;
    }

    /**
     * Insert the object into the quadtree. If the node exceeds the capacity, it will split and add all objects to their corresponding nodes.
     */
    insert(obj: QuadtreeObject<T>): void {
        // If we have subnodes, try to insert into them
        if (this.nodes.length > 0) {
            const index = this.getIndex(obj.bounds);
            if (index !== -1) {
                this.nodes[index].insert(obj);
                return;
            }
        }

        // Otherwise, store object here
        this.objects.push(obj);

        // If we exceed max objects and aren't at max level, split
        if (this.objects.length > this.maxObjects && this.level < this.maxLevels) {
            // Split if we haven't already
            if (this.nodes.length === 0) {
                this.split();
            }

            // Move objects to subnodes where possible
            let i = 0;
            while (i < this.objects.length) {
                const index = this.getIndex(this.objects[i].bounds);
                if (index !== -1) {
                    this.nodes[index].insert(this.objects.splice(i, 1)[0]);
                } else {
                    i++;
                }
            }
        }
    }

    /**
     * Return all objects that could collide with the given object.
     */
    retrieve(rect: Rectangle): QuadtreeObject<T>[] {
        const index = this.getIndex(rect);
        let returnObjects = [...this.objects];

        // If we have subnodes
        if (this.nodes.length > 0) {
            if (index !== -1) {
                // Object fits in a specific quadrant
                returnObjects = returnObjects.concat(this.nodes[index].retrieve(rect));
            } else {
                // Object spans multiple quadrants, check all
                for (const node of this.nodes) {
                    returnObjects = returnObjects.concat(node.retrieve(rect));
                }
            }
        }

        return returnObjects;
    }
}