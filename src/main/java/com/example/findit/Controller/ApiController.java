package com.example.findit.Controller;
import java.util.*;
import jakarta.validation.Valid;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import com.example.findit.Model.*;
import com.example.findit.Repository.*;
import com.example.findit.Service.MatchService;

@RestController
@RequestMapping("/api/v1")
public class ApiController {
  private final ItemRepository items;
  private final ClaimRepository claims;
  private final MatchService matcher;
  public ApiController(ItemRepository i, ClaimRepository c, MatchService m) { items = i; claims = c; matcher = m; }

  @GetMapping("/items")
  public List<Item> all() { return items.findAll(Sort.by(Sort.Direction.DESC, "id")); }

  @GetMapping("/items/{id}")
  public Item one(@PathVariable Long id) {
    return items.findById(id).orElseThrow(() -> error(HttpStatus.NOT_FOUND, "Item not found: " + id));
  }
  @PostMapping("/items")
  public Item create(@Valid @RequestBody Item item) {
    item.id = null; item.status = "OPEN";
    return items.save(item);
  }
  @PutMapping("/items/{id}")
  public Item update(@PathVariable Long id, @Valid @RequestBody Item item) {
    Item old = one(id);
    if (!old.type.equals(item.type) && !claims.findByItemId(id).isEmpty())
      throw error(HttpStatus.CONFLICT, "This item has claims, so its type cannot change");
    item.id = id; item.status = old.status;
    return items.save(item);
  }
  @DeleteMapping("/items/{id}") @Transactional
  public void delete(@PathVariable Long id) {
    Item item = one(id);
    claims.deleteAll(claims.findByItemId(id));
    items.delete(item);
  }

  @GetMapping("/matches")
  public List<MatchService.Match> matches() { return matcher.matches(items.findAll()); }

  @GetMapping("/claims")
  public List<Claim> allClaims() { return claims.findAll(Sort.by(Sort.Direction.DESC, "id")); }

  @PostMapping("/items/{id}/claims")
  public Claim claim(@PathVariable Long id, @Valid @RequestBody Claim c) {
    Item item = one(id);
    if (!item.type.equals("FOUND") || !item.status.equals("OPEN"))
      throw error(HttpStatus.CONFLICT, "Only open found items can be claimed");
    if (claims.findByItemId(id).stream().anyMatch(x -> x.email.equalsIgnoreCase(c.email)))
      throw error(HttpStatus.CONFLICT, "You already claimed this item");
    c.id = null; c.item = item; c.status = "PENDING"; c.createdAt = java.time.LocalDateTime.now();
    return claims.save(c);
  }
  @PutMapping("/claims/{id}") @Transactional
  public Claim decide(@PathVariable Long id, @RequestParam String status) {
    Claim c = claims.findById(id).orElseThrow(() -> error(HttpStatus.NOT_FOUND, "Claim not found"));
    if (!status.equals("APPROVED") && !status.equals("REJECTED")) throw error(HttpStatus.BAD_REQUEST, "Invalid status");
    if (!c.status.equals("PENDING")) throw error(HttpStatus.CONFLICT, "This claim was already decided");
    c.status = status;
    if (status.equals("APPROVED")) {
      c.item.status = "RETURNED";
      claims.findByItemId(c.item.id).stream().filter(x -> x.status.equals("PENDING")).forEach(x -> x.status = "REJECTED");
    }
    return c;
  }
  @GetMapping("/stats")
  public Map<String, Long> stats() {
    List<Item> list = items.findAll();
    return Map.of(
      "lost", list.stream().filter(i -> i.type.equals("LOST")).count(),
      "found", list.stream().filter(i -> i.type.equals("FOUND")).count(),
      "recovered", list.stream().filter(i -> i.status.equals("RETURNED")).count(),
      "pending", claims.findAll().stream().filter(c -> c.status.equals("PENDING")).count());
  }
  private ResponseStatusException error(HttpStatus s, String m) { return new ResponseStatusException(s, m); }
}
