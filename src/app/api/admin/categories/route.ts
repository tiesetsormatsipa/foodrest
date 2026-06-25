import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin, getSession } from '@/lib/auth';

function slugify(text: string): string {
  return text.toLowerCase().trim().replace(/[^\w\s-]/g, '').replace(/[\s_-]+/g, '-').replace(/^-+|-+$/g, '');
}

export async function GET(req: NextRequest) {
  try {
    // Public endpoint — anyone can list categories
    const { searchParams } = req.nextUrl;
    const includeInactive = searchParams.get('all') === 'true';

    const categories = await prisma.category.findMany({
      where: includeInactive ? {} : { isActive: true },
      orderBy: { sortOrder: 'asc' },
      include: { _count: { select: { restaurants: true } } },
    });

    return NextResponse.json({ success: true, data: categories });
  } catch {
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const admin = await requireAdmin();
    if (!admin) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

    const body = await req.json();
    const { name, slug, icon, color, description, sortOrder, isActive } = body;

    if (!name) return NextResponse.json({ success: false, error: 'Name is required' }, { status: 400 });

    const finalSlug = slug || slugify(name);

    // Check duplicate slug
    const existing = await prisma.category.findUnique({ where: { slug: finalSlug } });
    if (existing) return NextResponse.json({ success: false, error: 'A category with this slug already exists' }, { status: 400 });

    const category = await prisma.category.create({
      data: {
        name,
        slug: finalSlug,
        icon: icon || null,
        color: color || null,
        description: description || null,
        sortOrder: sortOrder || 0,
        isActive: isActive !== false,
      },
    });

    return NextResponse.json({ success: true, data: category }, { status: 201 });
  } catch {
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const admin = await requireAdmin();
    if (!admin) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

    const { id, ...body } = await req.json();
    if (!id) return NextResponse.json({ success: false, error: 'ID required' }, { status: 400 });

    const { name, slug, icon, color, description, sortOrder, isActive } = body;

    const updateData: any = {};
    if (name !== undefined) updateData.name = name;
    if (slug !== undefined) updateData.slug = slug;
    if (icon !== undefined) updateData.icon = icon;
    if (color !== undefined) updateData.color = color;
    if (description !== undefined) updateData.description = description;
    if (sortOrder !== undefined) updateData.sortOrder = parseInt(sortOrder, 10);
    if (isActive !== undefined) updateData.isActive = isActive;

    const updated = await prisma.category.update({ where: { id }, data: updateData });
    return NextResponse.json({ success: true, data: updated });
  } catch (err: any) {
    if (err.code === 'P2002') return NextResponse.json({ success: false, error: 'Slug already taken' }, { status: 400 });
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const admin = await requireAdmin();
    if (!admin) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

    const { id } = await req.json();
    if (!id) return NextResponse.json({ success: false, error: 'ID required' }, { status: 400 });

    // Unassign from restaurants before deleting
    await prisma.restaurant.updateMany({ where: { categoryId: id }, data: { categoryId: null } });
    await prisma.category.delete({ where: { id } });

    return NextResponse.json({ success: true, message: 'Category deleted' });
  } catch {
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
  }
}
